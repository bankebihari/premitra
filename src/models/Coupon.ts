import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const DISCOUNT_TYPES = ["PERCENT", "FLAT"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

const CouponSchema = new Schema(
  {
    // Stored uppercase so "save10" and "SAVE10" are the same coupon.
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    description: { type: String, default: "" },
    discountType: { type: String, enum: DISCOUNT_TYPES, required: true },
    discountValue: { type: Number, required: true, min: 0 },
    // 0 means unlimited.
    maxRedemptions: { type: Number, default: 0, min: 0 },
    redemptions: { type: Number, default: 0, min: 0 },
    // 0 means no minimum.
    minAmount: { type: Number, default: 0, min: 0 },
    validFrom: { type: Date, default: null },
    validUntil: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export type CouponDoc = InferSchemaType<typeof CouponSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Coupon: Model<CouponDoc> =
  (mongoose.models.Coupon as Model<CouponDoc>) ??
  mongoose.model<CouponDoc>("Coupon", CouponSchema);
