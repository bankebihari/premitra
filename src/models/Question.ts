import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const QuestionSchema = new Schema(
  {
    testId: { type: Schema.Types.ObjectId, ref: "Test", required: true, index: true },
    seriesId: { type: Schema.Types.ObjectId, ref: "Series", required: true, index: true },
    text: { type: String, required: true },
    textHi: { type: String, default: "" },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (v: string[]) => v.length >= 2 && v.length <= 6,
        message: "A question needs between 2 and 6 options.",
      },
    },
    optionsHi: { type: [String], default: [] },
    /*
      null means "imported but nobody has marked the answer yet". Such a
      question is a draft: it is never served in an attempt, and its test
      cannot be published until every question here has a real index.
    */
    correctIndex: {
      type: Number,
      default: null,
      min: 0,
      // A correctIndex past the end of `options` would silently mark every
      // attempt wrong, so reject it at write time.
      validate: {
        validator(this: { options?: string[] }, value: number | null) {
          if (value === null || value === undefined) return true;
          return !Array.isArray(this.options) || value < this.options.length;
        },
        message: "correctIndex must point at one of the provided options.",
      },
    },
    explanation: { type: String, default: "" },
    /*
      A link to a worked solution. Stored as a plain URL and only ever shown
      as a link — never embedded in an iframe, because that would let whatever
      is pasted here run inside the result page.
    */
    videoUrl: { type: String, default: "" },
    subject: { type: String, default: "", index: true },
    difficulty: { type: String, enum: ["EASY", "MEDIUM", "HARD"], default: "MEDIUM" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type QuestionDoc = InferSchemaType<typeof QuestionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Question: Model<QuestionDoc> =
  (mongoose.models.Question as Model<QuestionDoc>) ??
  mongoose.model<QuestionDoc>("Question", QuestionSchema);
