import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const SUBSCRIPTION_STATUS = ["ACTIVE", "EXPIRED", "CANCELLED"] as const;

const SubscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", default: null },
    planName: { type: String, default: "" },
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", default: null },
    allAccess: { type: Boolean, default: false },
    startsAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: true },
    status: { type: String, enum: SUBSCRIPTION_STATUS, default: "ACTIVE", index: true },
    amountPaid: { type: Number, default: 0 },
    sourceRequestId: {
      type: Schema.Types.ObjectId,
      ref: "SubscriptionRequest",
      default: null,
    },
    // Set when an admin grants access directly rather than via a payment request.
    grantedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    note: { type: String, default: "" },
  },
  { timestamps: true },
);

export type SubscriptionDoc = InferSchemaType<typeof SubscriptionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Subscription: Model<SubscriptionDoc> =
  (mongoose.models.Subscription as Model<SubscriptionDoc>) ??
  mongoose.model<SubscriptionDoc>("Subscription", SubscriptionSchema);
