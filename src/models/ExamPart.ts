import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/** One part of an exam paper, e.g. "Part 2 — General Studies, 40 marks". */
const ExamPartSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    /** The label on the badge, e.g. "Part 1". */
    part: { type: String, default: "", trim: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    questions: { type: Number, default: 0, min: 0 },
    marks: { type: Number, default: 0, min: 0 },
    /** Short status shown beside the part, e.g. "Qualifying only". */
    nature: { type: String, default: "", trim: true },
    /**
     * Whether these marks count towards merit. The merit total on every page
     * is summed from this flag rather than written down, so it cannot drift
     * away from the parts it is supposed to describe.
     */
    scoring: { type: Boolean, default: true },
    /**
     * Marks the part whose subject breakdown is analysed. Subject weightage
     * is a percentage of this part, not of the whole paper.
     */
    isCore: { type: Boolean, default: false },
    blurb: { type: String, default: "" },
    topics: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// A slug only has to be unique within its own exam.
ExamPartSchema.index({ examId: 1, slug: 1 }, { unique: true });

export type ExamPartDoc = InferSchemaType<typeof ExamPartSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ExamPart: Model<ExamPartDoc> =
  (mongoose.models.ExamPart as Model<ExamPartDoc>) ??
  mongoose.model<ExamPartDoc>("ExamPart", ExamPartSchema);
