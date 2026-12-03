import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A question a student has saved to come back to.
 *
 * Stored as its own row rather than a flag on the attempt: a student saves a
 * question, not an attempt of it, and the saved list has to survive the
 * attempt being retaken. The test and series are copied in so the saved page
 * can group and filter without loading every question first.
 */
const BookmarkSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    testId: { type: Schema.Types.ObjectId, ref: "Test", required: true },
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", required: true },
  },
  { timestamps: true },
);

// One row per student per question. The unique index is what makes the toggle
// safe against a double tap on a slow connection.
BookmarkSchema.index({ userId: 1, questionId: 1 }, { unique: true });

export type BookmarkDoc = InferSchemaType<typeof BookmarkSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Bookmark: Model<BookmarkDoc> =
  (mongoose.models.Bookmark as Model<BookmarkDoc>) ??
  mongoose.model<BookmarkDoc>("Bookmark", BookmarkSchema);
