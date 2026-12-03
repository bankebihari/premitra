import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/** How many questions this subject carried in one past paper. */
const PaperCountSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    /**
     * null means the subject did not appear in that paper's published
     * breakdown — which is not the same as appearing with zero questions, and
     * the tables show the difference.
     */
    questions: { type: Number, default: null, min: 0 },
  },
  { _id: false },
);

/**
 * A subject inside the exam's core part, with its weightage across papers.
 *
 * Question counts are stored per paper rather than as one "weight" number, so
 * the comparison table, the trend and the percentage are all computed from the
 * same figures and cannot disagree with each other.
 */
const ExamSubjectSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    name: { type: String, required: true, trim: true },
    /** Also the tag stored on every question, so it must stay stable. */
    slug: { type: String, required: true, lowercase: true, trim: true },
    paperCounts: { type: [PaperCountSchema], default: [] },
    /**
     * Editorial rather than derived: a subject can rise between the first and
     * last paper and still be best described as steady.
     */
    trend: { type: String, enum: ["up", "down", "steady"], default: "steady" },
    blurb: { type: String, default: "" },
    topics: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

ExamSubjectSchema.index({ examId: 1, slug: 1 }, { unique: true });

export type ExamSubjectDoc = InferSchemaType<typeof ExamSubjectSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ExamSubject: Model<ExamSubjectDoc> =
  (mongoose.models.ExamSubject as Model<ExamSubjectDoc>) ??
  mongoose.model<ExamSubjectDoc>("ExamSubject", ExamSubjectSchema);
