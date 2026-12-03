import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const ROLES = ["USER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // Absent for accounts created purely through Google sign-in.
    passwordHash: { type: String, default: null, select: false },
    image: { type: String, default: null },
    phone: { type: String, default: null, trim: true },
    role: { type: String, enum: ROLES, default: "USER", index: true },
    // Which sign-in methods this account has ever used.
    providers: { type: [String], default: [] },
    isBlocked: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: null },
    // Set when an admin creates the account on the user's behalf.
    createdByAdmin: { type: Boolean, default: false },
    mustChangePassword: { type: Boolean, default: false },
    /*
      The code this student shares. Generated on first use rather than at
      signup, so the existing accounts do not need backfilling and nobody
      carries a code they never asked for. Sparse, because a unique index over
      a field that is usually null would otherwise reject the second such row.
    */
    referralCode: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    /** Whose code they signed up with. Set once, at registration. */
    referredBy: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId };

export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) ??
  mongoose.model<UserDoc>("User", UserSchema);
