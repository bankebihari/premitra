import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const PlanSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    // Used in checkout URLs, so it stays stable even if the name changes.
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // null seriesId + allAccess true = unlocks every series.
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", default: null },
    allAccess: { type: Boolean, default: false },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },
    durationDays: { type: Number, required: true, min: 1 },
    tagline: { type: String, default: "" },
    features: { type: [String], default: [] },
    popular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type PlanDoc = InferSchemaType<typeof PlanSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Plan: Model<PlanDoc> =
  (mongoose.models.Plan as Model<PlanDoc>) ??
  mongoose.model<PlanDoc>("Plan", PlanSchema);
