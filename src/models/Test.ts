import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const TestSchema = new Schema(
  {
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", required: true, index: true },
    title: { type: String, required: true, trim: true },
    stage: { type: String, default: "" },
    description: { type: String, default: "" },
    durationMinutes: { type: Number, required: true, min: 1 },
    marksPerQuestion: { type: Number, default: 2 },
    negativeMarks: { type: Number, default: 0.66 },
    isFree: { type: Boolean, default: false },
    /*
      A real paper that was actually set, rather than a mock written for the
      series. Students look for these specifically, so they get their own
      archive page and are labelled wherever they appear.
    */
    isPreviousYear: { type: Boolean, default: false, index: true },
    /** The year the paper was set. 0 when unknown or not a past paper. */
    year: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0 },
    // Denormalised so test lists do not need a count query per row.
    questionCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type TestDoc = InferSchemaType<typeof TestSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Test: Model<TestDoc> =
  (mongoose.models.Test as Model<TestDoc>) ??
  mongoose.model<TestDoc>("Test", TestSchema);
