import { dbConnect } from "@/lib/mongodb";
import { Coupon } from "@/models/Coupon";

export type CouponResult =
  | {
      ok: true;
      couponId: string;
      code: string;
      description: string;
      discountAmount: number;
      finalAmount: number;
    }
  | { ok: false; error: string };

/**
 * Validates a coupon against an amount and returns the discounted total.
 *
 * Always call this server-side before trusting a price. The client shows a
 * preview of the discount, but the figure written to the payment request comes
 * from here.
 */
export async function applyCoupon(
  rawCode: string,
  amount: number,
): Promise<CouponResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a coupon code." };

  try {
    await dbConnect();
    const coupon = await Coupon.findOne({ code });

    if (!coupon || !coupon.isActive) {
      return { ok: false, error: "That coupon code is not valid." };
    }

    const now = new Date();
    if (coupon.validFrom && now < coupon.validFrom) {
      return { ok: false, error: "This coupon is not active yet." };
    }
    if (coupon.validUntil && now > coupon.validUntil) {
      return { ok: false, error: "This coupon has expired." };
    }
    if (coupon.maxRedemptions > 0 && coupon.redemptions >= coupon.maxRedemptions) {
      return { ok: false, error: "This coupon has been fully used." };
    }
    if (coupon.minAmount > 0 && amount < coupon.minAmount) {
      return {
        ok: false,
        error: `This coupon needs a minimum order of ₹${coupon.minAmount}.`,
      };
    }

    const raw =
      coupon.discountType === "PERCENT"
        ? (amount * coupon.discountValue) / 100
        : coupon.discountValue;

    // Never discount below zero, and keep money in whole rupees so the amount
    // matches what the student can actually send over UPI.
    const discountAmount = Math.min(Math.round(raw), amount);

    return {
      ok: true,
      couponId: String(coupon._id),
      code: coupon.code,
      description: coupon.description,
      discountAmount,
      finalAmount: amount - discountAmount,
    };
  } catch (error) {
    console.error("[coupons] validation failed:", error);
    return { ok: false, error: "Could not check that coupon. Please try again." };
  }
}

export function describeDiscount(type: string, value: number) {
  return type === "PERCENT" ? `${value}% off` : `₹${value} off`;
}
