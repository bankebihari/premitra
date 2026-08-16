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
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId };

export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) ??
  mongoose.model<UserDoc>("User", UserSchema);
