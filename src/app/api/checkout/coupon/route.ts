import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Plan } from "@/models/Plan";
import { applyCoupon } from "@/lib/coupons";

export const runtime = "nodejs";

/** Previews a coupon against a plan. Does not reserve or redeem it. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  let body: { code?: string; planSlug?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    await dbConnect();
    const plan = await Plan.findOne({ slug: body.planSlug, isActive: true })
      .select("price")
      .lean();

    if (!plan) {
      return NextResponse.json({ error: "Unknown plan." }, { status: 404 });
    }

    const result = await applyCoupon(body.code ?? "", plan.price);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 422 });
    }

    return NextResponse.json({
      ok: true,
      code: result.code,
      description: result.description,
      discountAmount: result.discountAmount,
      finalAmount: result.finalAmount,
    });
  } catch (error) {
    console.error("[checkout/coupon] failed:", error);
    return NextResponse.json({ error: "Could not check that coupon." }, { status: 500 });
  }
}
