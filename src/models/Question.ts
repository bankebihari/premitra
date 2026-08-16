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
    correctIndex: {
      type: Number,
      required: true,
      min: 0,
      // A correctIndex past the end of `options` would silently mark every
      // attempt wrong, so reject it at write time.
      validate: {
        validator(this: { options?: string[] }, value: number) {
          return !Array.isArray(this.options) || value < this.options.length;
        },
        message: "correctIndex must point at one of the provided options.",
      },
    },
    explanation: { type: String, default: "" },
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
