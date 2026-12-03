import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A message for one student: a new test in a series they own, a payment
 * approved, an admin announcement.
 *
 * Written one row per recipient rather than one row read by many. It costs
 * more writes, but "read" and "unread" are per-person, and a shared row would
 * need a separate table of who had seen it — which is the same number of rows
 * with an extra join.
 */
const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, default: "", maxlength: 500 },
    /** Where tapping it should go. Always an in-app path, never an external URL. */
    href: { type: String, default: "" },
    kind: {
      type: String,
      enum: ["TEST", "PAYMENT", "ANNOUNCEMENT"],
      default: "ANNOUNCEMENT",
    },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// The bell asks the same question on every page load: unread, newest first.
NotificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });

export type NotificationDoc = InferSchemaType<typeof NotificationSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Notification: Model<NotificationDoc> =
  (mongoose.models.Notification as Model<NotificationDoc>) ??
  mongoose.model<NotificationDoc>("Notification", NotificationSchema);
