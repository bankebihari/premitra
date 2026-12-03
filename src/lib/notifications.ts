import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Notification } from "@/models/Notification";
import { Subscription } from "@/models/Subscription";

export type NewNotification = {
  title: string;
  body?: string;
  href?: string;
  kind?: "TEST" | "PAYMENT" | "ANNOUNCEMENT";
};

/** One notification for one student. */
export async function notifyUser(
  userId: string | mongoose.Types.ObjectId,
  message: NewNotification,
) {
  await dbConnect();
  await Notification.create({ userId, ...message });
}

/**
 * Tells everyone with live access that something has arrived.
 *
 * Only active subscribers: a notification about a test that is still locked
 * for the reader is an advert, and an advert in the place reserved for "your
 * payment was approved" quickly teaches people to ignore the bell.
 *
 * insertMany with ordered:false so one bad row cannot stop the rest.
 */
export async function notifySubscribers(
  message: NewNotification,
  seriesId?: mongoose.Types.ObjectId | null,
) {
  await dbConnect();

  const now = new Date();
  const scope: Record<string, unknown> = {
    status: "ACTIVE",
    expiresAt: { $gt: now },
  };
  if (seriesId) {
    scope.$or = [{ allAccess: true }, { seriesId }];
  }

  const subs = await Subscription.find(scope).select("userId").lean();
  if (subs.length === 0) return 0;

  // One student can hold two subscriptions; they should still get one message.
  const userIds = [...new Set(subs.map((s) => String(s.userId)))];

  await Notification.insertMany(
    userIds.map((userId) => ({ userId, ...message })),
    { ordered: false },
  );

  return userIds.length;
}
