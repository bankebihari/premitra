import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const SeriesSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    exam: { type: String, default: "", trim: true },
    summary: { type: String, default: "" },
    description: { type: String, default: "" },
    language: { type: String, default: "English" },
    coverImage: { type: String, default: null },
    isPublished: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type SeriesDoc = InferSchemaType<typeof SeriesSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Series: Model<SeriesDoc> =
  (mongoose.models.Series as Model<SeriesDoc>) ??
  mongoose.model<SeriesDoc>("Series", SeriesSchema);
