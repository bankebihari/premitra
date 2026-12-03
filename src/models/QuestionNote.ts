import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A student's own note on a question — why they got it wrong, the formula they
 * forgot, the trick to remember.
 *
 * Separate from Bookmark because the two are used independently: plenty of
 * notes are written on questions that were never saved, and plenty of saved
 * questions never get a note.
 */
const QuestionNoteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    testId: { type: Schema.Types.ObjectId, ref: "Test", required: true },
    body: { type: String, default: "", maxlength: 2000 },
  },
  { timestamps: true },
);

QuestionNoteSchema.index({ userId: 1, questionId: 1 }, { unique: true });

export type QuestionNoteDoc = InferSchemaType<typeof QuestionNoteSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const QuestionNote: Model<QuestionNoteDoc> =
  (mongoose.models.QuestionNote as Model<QuestionNoteDoc>) ??
  mongoose.model<QuestionNoteDoc>("QuestionNote", QuestionNoteSchema);
