import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A short-lived, single-use token: password resets today, mobile OTPs next to
 * them.
 *
 * Only a hash of the token is stored. The plain value goes out in the email or
 * SMS and is never written down here, so a leaked database does not hand
 * anyone a working reset link for every account at once.
 */
const VerificationTokenSchema = new Schema(
  {
    /** Email address or phone number the token was issued for. */
    identifier: { type: String, required: true, lowercase: true, trim: true, index: true },
    purpose: {
      type: String,
      enum: ["PASSWORD_RESET", "PHONE_LOGIN"],
      required: true,
    },
    tokenHash: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    /** Wrong guesses, so an OTP cannot be brute-forced six digits at a time. */
    attempts: { type: Number, default: 0 },
  },
  { timestamps: true },
);

/*
  Mongo removes the row once it expires. Nothing else has to sweep up, and an
  abandoned reset link cannot sit in the database for months.
*/
VerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type VerificationTokenDoc = InferSchemaType<typeof VerificationTokenSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const VerificationToken: Model<VerificationTokenDoc> =
  (mongoose.models.VerificationToken as Model<VerificationTokenDoc>) ??
  mongoose.model<VerificationTokenDoc>("VerificationToken", VerificationTokenSchema);
