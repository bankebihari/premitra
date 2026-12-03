import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { Subscription } from "@/models/Subscription";
import { Plan } from "@/models/Plan";
import { User } from "@/models/User";
import { guardAdminApi } from "@/lib/session";
import { notifyUser } from "@/lib/notifications";
import { sendMail, approvedEmail } from "@/lib/mail";
import { siteUrl } from "@/lib/tokens";

export const runtime = "nodejs";

const PAGE_SIZE = 25;

/** GET /api/admin/subscriptions?q=&status=&page= — who has access, and until when. */
export async function GET(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const status = url.searchParams.get("status") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));

  try {
    await dbConnect();
    const now = new Date();

    const filter: Record<string, unknown> = {};

    /*
      "Active" is asked of the clock, not of the status field. A subscription
      whose last day passed is still marked ACTIVE until somebody writes to
      it, so filtering on the field alone would show expired students as
      having access — the exact question this page exists to answer.
    */
    if (status === "ACTIVE") {
      filter.status = "ACTIVE";
      filter.expiresAt = { $gt: now };
    } else if (status === "EXPIRED") {
      filter.$or = [{ status: "EXPIRED" }, { expiresAt: { $lte: now } }];
    } else if (status === "CANCELLED") {
      filter.status = "CANCELLED";
    }

    // Search is on the person, not the subscription, so the ids are resolved
    // first and the subscriptions filtered to them.
    if (q) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matches = await User.find({
        $or: [
          { name: { $regex: safe, $options: "i" } },
          { email: { $regex: safe, $options: "i" } },
          { phone: { $regex: safe, $options: "i" } },
        ],
      })
        .select("_id")
        .lean();
      filter.userId = { $in: matches.map((m) => m._id) };
    }

    const [rows, total] = await Promise.all([
      Subscription.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean(),
      Subscription.countDocuments(filter),
    ]);

    // One lookup for the names rather than one query per row.
    const users = await User.find({ _id: { $in: rows.map((r) => r.userId) } })
      .select("name email phone")
      .lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));

    return NextResponse.json({
      subscriptions: rows.map((s) => {
        const owner = byId.get(String(s.userId));
        return {
          id: String(s._id),
          userId: String(s.userId),
          userName: owner?.name ?? "Deleted account",
          userEmail: owner?.email ?? "",
          planName: s.planName,
          allAccess: s.allAccess,
          startsAt: s.startsAt,
          expiresAt: s.expiresAt,
          amountPaid: s.amountPaid,
          // Granted by hand when there is no payment request behind it.
          granted: s.sourceRequestId === null,
          note: s.note,
          active: s.status === "ACTIVE" && s.expiresAt > now,
          status: s.status,
        };
      }),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    });
  } catch (error) {
    console.error("[admin/subscriptions GET] failed:", error);
    return NextResponse.json(
      { error: "Could not load subscriptions." },
      { status: 500 },
    );
  }
}

const grantSchema = z.object({
  userId: z.string().trim().min(1),
  planId: z.string().trim().min(1),
  // An override for the odd case — a week's trial, or making good on a
  // complaint — without having to invent a plan for it.
  days: z.coerce.number().int().min(1).max(3650).optional(),
  note: z.string().trim().max(200).optional(),
});

/**
 * POST /api/admin/subscriptions — give a student access without a payment.
 *
 * The same subscription a payment approval creates, minus the payment: it
 * stacks on any days the student already has, so granting a month to someone
 * mid-subscription adds to the end rather than cutting it short.
 */
export async function POST(request: Request) {
  const { user: admin, response } = await guardAdminApi();
  if (response) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = grantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the form." }, { status: 422 });
  }

  const { userId, planId, days, note } = parsed.data;
  if (
    !mongoose.Types.ObjectId.isValid(userId) ||
    !mongoose.Types.ObjectId.isValid(planId)
  ) {
    return NextResponse.json({ error: "Unknown user or plan." }, { status: 404 });
  }

  try {
    await dbConnect();

    const [student, plan] = await Promise.all([
      User.findById(userId).select("name email").lean(),
      Plan.findById(planId).lean(),
    ]);
    if (!student) return NextResponse.json({ error: "Unknown user." }, { status: 404 });
    if (!plan) return NextResponse.json({ error: "Unknown plan." }, { status: 404 });

    const now = new Date();
    const current = await Subscription.findOne({
      userId,
      status: "ACTIVE",
      expiresAt: { $gt: now },
    })
      .sort({ expiresAt: -1 })
      .select("expiresAt")
      .lean();

    const startsAt = current ? current.expiresAt : now;
    const length = days ?? plan.durationDays;
    const expiresAt = new Date(startsAt.getTime() + length * 24 * 60 * 60 * 1000);

    const subscription = await Subscription.create({
      userId,
      planId: plan._id,
      planName: plan.name,
      seriesId: plan.seriesId ?? null,
      allAccess: plan.allAccess,
      startsAt,
      expiresAt,
      status: "ACTIVE",
      amountPaid: 0,
      // No request behind it: this is what marks a grant apart from a payment
      // in the list, and in any revenue figure read off these rows later.
      sourceRequestId: null,
      grantedBy: admin!.id,
      note: note || "Granted from the admin panel",
    });

    console.info(
      `[admin/subscriptions] ${admin!.email} granted ${plan.name} to ${student.email} until ${expiresAt.toISOString()}`,
    );

    // Told both ways: the bell is seen by whoever is already on the site, the
    // email reaches whoever is not.
    await Promise.allSettled([
      notifyUser(userId, {
        title: "Your access is open",
        body: `${plan.name} is active until ${expiresAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`,
        href: "/dashboard",
        kind: "PAYMENT",
      }),
      student.email
        ? sendMail({
            to: student.email,
            ...approvedEmail(
              student.name,
              plan.name,
              expiresAt,
              siteUrl("/dashboard"),
            ),
          })
        : Promise.resolve(),
    ]);

    return NextResponse.json(
      {
        ok: true,
        subscription: {
          id: String(subscription._id),
          planName: plan.name,
          expiresAt,
          extended: Boolean(current),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[admin/subscriptions POST] failed:", error);
    return NextResponse.json({ error: "Could not grant access." }, { status: 500 });
  }
}
