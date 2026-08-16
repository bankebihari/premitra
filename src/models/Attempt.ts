import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const AnswerSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    selectedIndex: { type: Number, default: null },
    markedForReview: { type: Boolean, default: false },
    timeSpentSec: { type: Number, default: 0 },
  },
  { _id: false },
);

const AttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    testId: { type: Schema.Types.ObjectId, ref: "Test", required: true, index: true },
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", required: true },
    answers: { type: [AnswerSchema], default: [] },
    startedAt: { type: Date, required: true },
    // Deadline computed at start, so a page reload cannot extend the clock.
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["IN_PROGRESS", "SUBMITTED"],
      default: "IN_PROGRESS",
      index: true,
    },
    autoSubmitted: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    wrongCount: { type: Number, default: 0 },
    unattemptedCount: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    /*
      Per-subject results are snapshotted at submit time rather than recomputed
      later, so an edited or deleted question cannot silently rewrite a
      student's past report.
    */
    subjectStats: {
      type: [
        {
          subject: { type: String, default: "" },
          total: { type: Number, default: 0 },
          correct: { type: Number, default: 0 },
          wrong: { type: Number, default: 0 },
          skipped: { type: Number, default: 0 },
          _id: false,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export type AttemptDoc = InferSchemaType<typeof AttemptSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Attempt: Model<AttemptDoc> =
  (mongoose.models.Attempt as Model<AttemptDoc>) ??
  mongoose.model<AttemptDoc>("Attempt", AttemptSchema);
