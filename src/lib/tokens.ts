import { createHash, randomBytes, randomInt } from "node:crypto";
import { dbConnect } from "@/lib/mongodb";
import { VerificationToken } from "@/models/VerificationToken";

/**
 * Issuing and redeeming single-use tokens — reset links and login codes.
 *
 * Tokens are stored hashed. SHA-256 with no salt is right here and wrong for
 * passwords: these values are 32 random bytes (or a six-digit code with a
 * three-minute life and an attempt limit), so there is no dictionary to run
 * against them, and an unsalted hash is what lets us look a token up by value
 * instead of scanning every row.
 */

export const RESET_TOKEN_HOURS = 1;
export const OTP_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;

function hash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueResetToken(email: string) {
  await dbConnect();

  const token = randomBytes(32).toString("hex");

  /*
    Any earlier reset for this address is dropped. Asking twice should leave
    exactly one working link — the newest — rather than a handful of live ones.
  */
  await VerificationToken.deleteMany({
    identifier: email.toLowerCase(),
    purpose: "PASSWORD_RESET",
  });

  await VerificationToken.create({
    identifier: email.toLowerCase(),
    purpose: "PASSWORD_RESET",
    tokenHash: hash(token),
    expiresAt: new Date(Date.now() + RESET_TOKEN_HOURS * 60 * 60 * 1000),
  });

  return token;
}

export async function issueOtp(phone: string) {
  await dbConnect();

  // randomInt, not Math.random: this is a credential, however short-lived.
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

  await VerificationToken.deleteMany({ identifier: phone, purpose: "PHONE_LOGIN" });

  await VerificationToken.create({
    identifier: phone,
    purpose: "PHONE_LOGIN",
    tokenHash: hash(code),
    expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000),
  });

  return code;
}

export type RedeemResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "expired" | "used" | "too-many" };

/**
 * Checks a token and burns it. Marking it used is part of the same call: a
 * caller that forgets to do it afterwards would leave a reset link working for
 * anyone who saw the email later.
 */
export async function redeemToken(
  identifier: string,
  purpose: "PASSWORD_RESET" | "PHONE_LOGIN",
  token: string,
): Promise<RedeemResult> {
  await dbConnect();

  const row = await VerificationToken.findOne({
    identifier: identifier.toLowerCase(),
    purpose,
  });

  if (!row) return { ok: false, reason: "invalid" };
  if (row.usedAt) return { ok: false, reason: "used" };
  if (row.expiresAt <= new Date()) return { ok: false, reason: "expired" };
  if (row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: "too-many" };

  if (row.tokenHash !== hash(token)) {
    await VerificationToken.updateOne({ _id: row._id }, { $inc: { attempts: 1 } });
    return { ok: false, reason: "invalid" };
  }

  await VerificationToken.updateOne({ _id: row._id }, { $set: { usedAt: new Date() } });
  return { ok: true };
}

/** The site's own origin, for links inside emails. */
export function siteUrl(path = "") {
  const base =
    process.env.NEXTAUTH_URL ??
    process.env.AUTH_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";
  return `${base.replace(/\/$/, "")}${path}`;
}
