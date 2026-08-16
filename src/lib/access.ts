import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Subscription } from "@/models/Subscription";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";

export type AccessState = {
  hasAccess: boolean;
  subscription: {
    id: string;
    planName: string;
    startsAt: Date;
    expiresAt: Date;
    allAccess: boolean;
    daysLeft: number;
  } | null;
  pendingRequest: {
    id: string;
    planName: string;
    amount: number;
    createdAt: Date;
  } | null;
  lastRejection: { planName: string; adminNote: string; reviewedAt: Date | null } | null;
};

/**
 * The single source of truth for "can this user open paid content".
 *
 * Expiry is compared against the database's own clock via a query rather than
 * trusting a status field, so a subscription that lapsed without anyone
 * running a cleanup job still reads as expired.
 */
export async function getAccessState(
  userId: string,
  seriesId?: string,
): Promise<AccessState> {
  const empty: AccessState = {
    hasAccess: false,
    subscription: null,
    pendingRequest: null,
    lastRejection: null,
  };

  if (!mongoose.Types.ObjectId.isValid(userId)) return empty;

  try {
    await dbConnect();
    const now = new Date();

    const seriesClause: Record<string, unknown>[] = [{ allAccess: true }];
    if (seriesId && mongoose.Types.ObjectId.isValid(seriesId)) {
      seriesClause.push({ seriesId: new mongoose.Types.ObjectId(seriesId) });
    }

    const [active, pending, rejected] = await Promise.all([
      Subscription.findOne({
        userId,
        status: "ACTIVE",
        expiresAt: { $gt: now },
        ...(seriesId ? { $or: seriesClause } : {}),
      })
        .sort({ expiresAt: -1 })
        .lean(),
      SubscriptionRequest.findOne({ userId, status: "PENDING" })
        .sort({ createdAt: -1 })
        .lean(),
      SubscriptionRequest.findOne({ userId, status: "REJECTED" })
        .sort({ reviewedAt: -1 })
        .lean(),
    ]);

    return {
      hasAccess: Boolean(active),
      subscription: active
        ? {
            id: String(active._id),
            planName: active.planName,
            startsAt: active.startsAt,
            expiresAt: active.expiresAt,
            allAccess: active.allAccess,
            daysLeft: Math.max(
              0,
              Math.ceil((active.expiresAt.getTime() - now.getTime()) / 86_400_000),
            ),
          }
        : null,
      pendingRequest: pending
        ? {
            id: String(pending._id),
            planName: pending.planName,
            amount: pending.amount,
            createdAt: pending.createdAt,
          }
        : null,
      lastRejection:
        rejected && !active
          ? {
              planName: rejected.planName,
              adminNote: rejected.adminNote,
              reviewedAt: rejected.reviewedAt ?? null,
            }
          : null,
    };
  } catch (error) {
    console.error("[access] lookup failed:", error);
    return empty;
  }
}
