import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const REQUEST_STATUS = ["PENDING", "APPROVED", "REJECTED"] as const;

const SubscriptionRequestSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    planName: { type: String, default: "" },
    // `amount` is what the student actually owes after any discount.
    amount: { type: Number, required: true, min: 0 },
    originalAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: "", uppercase: true, trim: true },
    couponId: { type: Schema.Types.ObjectId, ref: "Coupon", default: null },
    discountAmount: { type: Number, default: 0, min: 0 },
    payerName: { type: String, default: "", trim: true },
    utr: { type: String, default: "", trim: true },
    // Path served through the authenticated /api/uploads route, never publicly.
    proofPath: { type: String, default: null },
    note: { type: String, default: "" },
    status: { type: String, enum: REQUEST_STATUS, default: "PENDING", index: true },
    adminNote: { type: String, default: "" },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type SubscriptionRequestDoc = InferSchemaType<typeof SubscriptionRequestSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const SubscriptionRequest: Model<SubscriptionRequestDoc> =
  (mongoose.models.SubscriptionRequest as Model<SubscriptionRequestDoc>) ??
  mongoose.model<SubscriptionRequestDoc>(
    "SubscriptionRequest",
    SubscriptionRequestSchema,
  );
