import { randomInt } from "node:crypto";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";

/*
  No I, O, 0 or 1. These codes get read off a phone screen and typed by
  somebody else, and those four are the pairs that get mistyped.
*/
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

function makeCode() {
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    out += ALPHABET[randomInt(0, ALPHABET.length)];
  }
  return out;
}

/**
 * The student's referral code, created the first time they look at it.
 *
 * Retries on collision rather than trusting one draw: 32^6 is a large space,
 * but "large" is not "never", and the unique index would otherwise surface as
 * a 500 on somebody's referral page.
 */
export async function getOrCreateReferralCode(userId: string): Promise<string | null> {
  await dbConnect();

  const existing = await User.findById(userId).select("referralCode").lean();
  if (!existing) return null;
  if (existing.referralCode) return existing.referralCode;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode();
    try {
      await User.updateOne({ _id: userId }, { $set: { referralCode: code } });
      return code;
    } catch (error) {
      if ((error as { code?: number })?.code === 11000) continue;
      throw error;
    }
  }

  console.error("[referrals] could not allocate a code after five attempts");
  return null;
}

/** Who this code belongs to, or null. */
export async function findReferrer(code: string) {
  if (!code) return null;
  await dbConnect();
  return User.findOne({ referralCode: code.toUpperCase().trim() }).select("_id name").lean();
}

/** How many accounts signed up with this student's code. */
export async function countReferrals(userId: string) {
  await dbConnect();
  return User.countDocuments({ referredBy: userId });
}
