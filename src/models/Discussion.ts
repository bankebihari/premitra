import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A doubt asked under a question, and the replies to it.
 *
 * `parentId` makes it a two-level thread rather than a free tree: a comment is
 * either a question or a reply to one. Deeper nesting reads badly on a phone,
 * which is where almost all of this will be read.
 */
const DiscussionSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true, index: true },
    testId: { type: Schema.Types.ObjectId, ref: "Test", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    /** The top-level comment this one answers, or null when it is the top. */
    parentId: { type: Schema.Types.ObjectId, ref: "Discussion", default: null, index: true },
    body: { type: String, required: true, trim: true, maxlength: 1500 },
    /** Set by an admin reply, so a verified answer can be marked as such. */
    byAdmin: { type: Boolean, default: false },
    /*
      Soft delete. The row stays so its replies keep their parent, but the text
      goes — an admin removing abuse should not take the thread with it.
    */
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

DiscussionSchema.index({ questionId: 1, createdAt: 1 });

export type DiscussionDoc = InferSchemaType<typeof DiscussionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Discussion: Model<DiscussionDoc> =
  (mongoose.models.Discussion as Model<DiscussionDoc>) ??
  mongoose.model<DiscussionDoc>("Discussion", DiscussionSchema);
