import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * An exam the site prepares students for.
 *
 * This exists so the syllabus and exam-pattern pages are not written for one
 * exam in the source. A second exam is added from the admin panel, not by a
 * developer editing a content file and redeploying.
 */
const ExamSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    /** Short form used in headings, e.g. "BPSC TRE 4.0". */
    shortName: { type: String, default: "", trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /** The conducting body, shown as the eyebrow badge. */
    authority: { type: String, default: "", trim: true },
    /** One paragraph under the page title. */
    intro: { type: String, default: "" },
    /**
     * Where the figures came from and how far to trust them. Shown verbatim
     * above the analysis, because the numbers are published analysis rather
     * than an official document and the student deserves to know that.
     */
    caveat: { type: String, default: "" },
    /** Labels of the past papers compared, oldest first, e.g. ["TRE 1.0", …]. */
    paperLabels: { type: [String], default: [] },
    isPublished: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type ExamDoc = InferSchemaType<typeof ExamSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Exam: Model<ExamDoc> =
  (mongoose.models.Exam as Model<ExamDoc>) ?? mongoose.model<ExamDoc>("Exam", ExamSchema);
