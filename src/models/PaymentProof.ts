import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A payment screenshot, stored as bytes in the database.
 *
 * These used to be written to `uploads/` on the local filesystem, which works
 * on a laptop and silently fails on a serverless host: the function's
 * filesystem is read-only apart from /tmp, and /tmp does not survive the
 * container. A student who attached a screenshot could not submit at all, and
 * anything that had been written would be gone before an admin looked at it.
 *
 * Proofs are small, rare and already private, so the database is the simplest
 * place that actually keeps them. Move this to object storage if the volume
 * ever justifies it — only this model and the read route would change.
 */
const PaymentProofSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
);

export type PaymentProofDoc = InferSchemaType<typeof PaymentProofSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const PaymentProof: Model<PaymentProofDoc> =
  (mongoose.models.PaymentProof as Model<PaymentProofDoc>) ??
  mongoose.model<PaymentProofDoc>("PaymentProof", PaymentProofSchema);
