import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";
import { Subscription } from "@/models/Subscription";
import { Plan } from "@/models/Plan";
import { Coupon } from "@/models/Coupon";
import { User } from "@/models/User";
import { guardAdminApi } from "@/lib/session";
import { approvedEmail, rejectedEmail, sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/tokens";

export const runtime = "nodejs";

const bodySchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  adminNote: z.string().trim().max(500).optional().default(""),
});

/**
 * Looks up the student and emails them. Failures are logged, never thrown: a
 * review already written to the database must not be reported as failed
 * because the mail server was down.
 */
async function notify(
  userId: mongoose.Types.ObjectId,
  build: (name: string) => { subject: string; text: string; html: string },
) {
  try {
    const user = await User.findById(userId).select("name email").lean();
    if (!user?.email) return;
    await sendMail({ to: user.email, ...build(user.name) });
  } catch (error) {
    console.error("[admin/requests] could not email the student:", error);
  }
}

export async function POST(request: Request, ctx: RouteContext<"/api/admin/requests/[id]">) {
  const { user: admin, response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown request." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 422 });
  }

  const { action, adminNote } = parsed.data;
  const nextStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";

  try {
    await dbConnect();

    /*
      Claim the request atomically. Filtering on status PENDING means a second
      click (or a second admin) cannot approve the same payment twice and
      create two overlapping subscriptions.
    */
    const claimed = await SubscriptionRequest.findOneAndUpdate(
      { _id: id, status: "PENDING" },
      {
        $set: {
          status: nextStatus,
          adminNote,
          reviewedBy: admin!.id,
          reviewedAt: new Date(),
        },
      },
      { new: true },
    );

    if (!claimed) {
      const exists = await SubscriptionRequest.findById(id).select("status").lean();
      return NextResponse.json(
        {
          error: exists
            ? `This request was already ${exists.status.toLowerCase()}.`
            : "Unknown request.",
        },
        { status: exists ? 409 : 404 },
      );
    }

    if (action === "REJECT") {
      await notify(claimed.userId, (name) =>
        rejectedEmail(name, claimed.planName, adminNote, siteUrl("/pricing")),
      );
      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    // --- Approval: create the subscription ---
    try {
      const plan = await Plan.findById(claimed.planId).lean();
      if (!plan) throw new Error(`Plan ${claimed.planId} no longer exists`);

      const now = new Date();

      // If they already hold access, stack the new period on top of the old
      // expiry rather than throwing away the days they paid for.
      const current = await Subscription.findOne({
        userId: claimed.userId,
        status: "ACTIVE",
        expiresAt: { $gt: now },
      })
        .sort({ expiresAt: -1 })
        .select("expiresAt")
        .lean();

      const startsAt = current ? current.expiresAt : now;
      const expiresAt = new Date(
        startsAt.getTime() + plan.durationDays * 24 * 60 * 60 * 1000,
      );

      const subscription = await Subscription.create({
        userId: claimed.userId,
        planId: plan._id,
        planName: plan.name,
        seriesId: plan.seriesId ?? null,
        allAccess: plan.allAccess,
        startsAt,
        expiresAt,
        status: "ACTIVE",
        amountPaid: claimed.amount,
        sourceRequestId: claimed._id,
        grantedBy: admin!.id,
      });

      // Count the redemption only now — a coupon typed at checkout but never
      // approved should not eat into a limited-use campaign.
      if (claimed.couponId) {
        await Coupon.updateOne({ _id: claimed.couponId }, { $inc: { redemptions: 1 } });
      }

      console.info(
        `[admin/requests] ${admin!.email} approved ${claimed._id} → subscription ${subscription._id}`,
      );

      /*
        Told by email, because the student has no other way of knowing. Until
        now the only signal that a payment went through was the subscription
        page changing, which meant refreshing it and hoping.
      */
      await notify(claimed.userId, (name) =>
        approvedEmail(name, plan.name, subscription.expiresAt, siteUrl("/dashboard")),
      );

      return NextResponse.json({
        ok: true,
        status: "APPROVED",
        subscription: {
          id: String(subscription._id),
          expiresAt: subscription.expiresAt,
        },
      });
    } catch (error) {
      // Put the request back in the queue so the payment is not silently lost.
      await SubscriptionRequest.updateOne(
        { _id: claimed._id },
        { $set: { status: "PENDING", reviewedBy: null, reviewedAt: null } },
      );
      console.error("[admin/requests] approval rolled back:", error);
      return NextResponse.json(
        {
          error:
            "Could not create the subscription, so the request was returned to the queue.",
        },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("[admin/requests POST] failed:", error);
    return NextResponse.json({ error: "Could not update the request." }, { status: 500 });
  }
}
