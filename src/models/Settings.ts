import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * A single settings document. `key` is pinned to "site" so there can only ever
 * be one, and the admin panel edits it in place.
 */
const SettingsSchema = new Schema(
  {
    key: { type: String, default: "site", unique: true },
    brandName: { type: String, default: "PrepMitra" },
    whatsappNumber: { type: String, default: "919876543210" },
    upiId: { type: String, default: "" },
    upiName: { type: String, default: "" },
    supportEmail: { type: String, default: "" },
    phoneDisplay: { type: String, default: "" },
    addressLine: { type: String, default: "" },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof SettingsSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Settings: Model<SettingsDoc> =
  (mongoose.models.Settings as Model<SettingsDoc>) ??
  mongoose.model<SettingsDoc>("Settings", SettingsSchema);
