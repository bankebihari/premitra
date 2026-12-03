import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * How many days in a row a student has done the daily quiz.
 *
 * `graceUsed` is the one unobvious field. A streak that snaps the first time
 * someone has a busy day gets abandoned, and the habit goes with it — so one
 * missed day is forgiven per streak. Miss a second, and it resets properly.
 */
const StreakSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    /** The last day counted, as "YYYY-MM-DD" in India time. */
    lastDay: { type: String, default: "" },
    graceUsed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type StreakDoc = InferSchemaType<typeof StreakSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Streak: Model<StreakDoc> =
  (mongoose.models.Streak as Model<StreakDoc>) ??
  mongoose.model<StreakDoc>("Streak", StreakSchema);
