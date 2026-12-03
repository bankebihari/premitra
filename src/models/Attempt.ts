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
    /*
      Null for a practice run or the daily quiz: those pull questions from
      across the syllabus and belong to no single test. A TEST attempt always
      has both, and only a TEST attempt is ranked, so nothing downstream has to
      cope with a ranked attempt that has no test.
    */
    testId: { type: Schema.Types.ObjectId, ref: "Test", default: null, index: true },
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", default: null },
    /*
      The questions asked, stored only when there is no test to read them from.
      Snapshotted at the start so a practice set cannot change under the
      student halfway through.
    */
    questionIds: { type: [Schema.Types.ObjectId], ref: "Question", default: [] },
    /** The subject a practice set was drawn from, for the history list. */
    subjectTag: { type: String, default: "" },
    /*
      Only a TEST attempt is ranked and only a TEST attempt counts towards
      series progress. Practice and the daily quiz use the same player and the
      same scoring, but they must never appear on a leaderboard — otherwise a
      student can climb it by drilling the same five questions.
    */
    mode: {
      type: String,
      enum: ["TEST", "PRACTICE", "DAILY"],
      default: "TEST",
      index: true,
    },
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
    /*
      Rank is stored, not computed on every view: working it out needs a count
      across every attempt of the test, and a result page is read far more
      often than it is written. It is stamped at submit time and refreshed when
      someone else submits, with rankedAt saying how fresh the figure is so the
      page never implies a number is live when it is not.
    */
    // Summed from the per-question timings at submit, so the leaderboard can
    // break ties on it without re-reading every answer of every attempt.
    totalTimeSec: { type: Number, default: 0 },
    rank: { type: Number, default: null },
    percentile: { type: Number, default: null },
    totalCandidates: { type: Number, default: 0 },
    rankedAt: { type: Date, default: null },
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

// Ranking counts "how many scored more than me on this test", so the index has
// to carry the test, the status and the score together.
AttemptSchema.index({ testId: 1, status: 1, mode: 1, score: -1 });

export type AttemptDoc = InferSchemaType<typeof AttemptSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Attempt: Model<AttemptDoc> =
  (mongoose.models.Attempt as Model<AttemptDoc>) ??
  mongoose.model<AttemptDoc>("Attempt", AttemptSchema);
