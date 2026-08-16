import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Coupon } from "@/models/Coupon";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { couponSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/coupons/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown coupon." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = couponSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  const update: Record<string, unknown> = { ...parsed.data };
  if ("validFrom" in parsed.data) {
    update.validFrom = parsed.data.validFrom ? new Date(parsed.data.validFrom) : null;
  }
  if ("validUntil" in parsed.data) {
    update.validUntil = parsed.data.validUntil ? new Date(parsed.data.validUntil) : null;
  }

  try {
    await dbConnect();
    const updated = await Coupon.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown coupon." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That code already exists.", fields: { code: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/coupons PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the coupon." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/coupons/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown coupon." }, { status: 404 });
  }

  try {
    await dbConnect();
    const coupon = await Coupon.findById(id).select("redemptions").lean();
    if (!coupon) return NextResponse.json({ error: "Unknown coupon." }, { status: 404 });

    // Keep any coupon that has actually been used, so past requests still
    // explain the discount they were given.
    if (coupon.redemptions > 0) {
      await Coupon.findByIdAndUpdate(id, { $set: { isActive: false } });
      return NextResponse.json({
        ok: true,
        deactivatedInstead: true,
        message: `Used ${coupon.redemptions} time${coupon.redemptions === 1 ? "" : "s"}, so it was switched off rather than deleted.`,
      });
    }

    await Coupon.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/coupons DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the coupon." }, { status: 500 });
  }
}
