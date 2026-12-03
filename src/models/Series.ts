import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const SeriesSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /*
      The free-text label, kept so existing rows keep reading correctly.
      examId is the real link; exam is only a fallback when it is not set.
    */
    exam: { type: String, default: "", trim: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", default: null, index: true },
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
