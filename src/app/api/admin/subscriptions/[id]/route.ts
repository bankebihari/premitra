import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { Subscription } from "@/models/Subscription";
import { guardAdminApi } from "@/lib/session";
import { notifyUser } from "@/lib/notifications";

export const runtime = "nodejs";

const patchSchema = z.object({
  status: z.enum(["ACTIVE", "CANCELLED"]),
});

/**
 * PATCH /api/admin/subscriptions/[id] — end access early, or put it back.
 *
 * Cancelling rather than deleting: the row is the record of what a student was
 * given and when, and a refund argument six weeks later is won or lost on it.
 */
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/subscriptions/[id]">,
) {
  const { user: admin, response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown subscription." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 422 });
  }

  try {
    await dbConnect();

    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return NextResponse.json({ error: "Unknown subscription." }, { status: 404 });
    }

    /*
      Restoring one whose last day has already passed would put a row back
      that reads ACTIVE and grants nothing, which is worse than refusing: the
      admin would think the student had been fixed.
    */
    if (parsed.data.status === "ACTIVE" && subscription.expiresAt <= new Date()) {
      return NextResponse.json(
        { error: "This period has already ended. Grant a new one instead." },
        { status: 400 },
      );
    }

    subscription.status = parsed.data.status;
    await subscription.save();

    console.info(
      `[admin/subscriptions] ${admin!.email} set ${id} to ${parsed.data.status}`,
    );

    if (parsed.data.status === "CANCELLED") {
      await notifyUser(subscription.userId, {
        title: "Your access has been ended",
        body: "Get in touch on WhatsApp if you think this is a mistake.",
        href: "/subscription",
        kind: "PAYMENT",
      });
    }

    return NextResponse.json({ ok: true, status: parsed.data.status });
  } catch (error) {
    console.error("[admin/subscriptions PATCH] failed:", error);
    return NextResponse.json(
      { error: "Could not update the subscription." },
      { status: 500 },
    );
  }
}
