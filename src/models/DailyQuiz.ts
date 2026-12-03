import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * One short quiz a day, the same for everybody.
 *
 * The day is stored as a plain "YYYY-MM-DD" string in India time rather than a
 * Date. A Date would be a UTC instant, and "today's quiz" would then roll over
 * at 5:30am local — in the middle of the morning study slot this is built for.
 */
const DailyQuizSchema = new Schema(
  {
    day: { type: String, required: true, unique: true, index: true },
    questionIds: { type: [Schema.Types.ObjectId], ref: "Question", default: [] },
  },
  { timestamps: true },
);

export type DailyQuizDoc = InferSchemaType<typeof DailyQuizSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const DailyQuiz: Model<DailyQuizDoc> =
  (mongoose.models.DailyQuiz as Model<DailyQuizDoc>) ??
  mongoose.model<DailyQuizDoc>("DailyQuiz", DailyQuizSchema);
