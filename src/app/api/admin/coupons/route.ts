import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { Coupon } from "@/models/Coupon";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,24}$/, "3–24 characters: letters, numbers and hyphens"),
  description: z.string().trim().max(120).optional().default(""),
  discountType: z.enum(["PERCENT", "FLAT"]),
  discountValue: z.coerce.number().min(1, "Enter a discount amount"),
  maxRedemptions: z.coerce.number().int().min(0).default(0),
  minAmount: z.coerce.number().min(0).default(0),
  validFrom: z.string().optional().nullable(),
  validUntil: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

function refineDates(data: z.infer<typeof couponSchema>) {
  const from = data.validFrom ? new Date(data.validFrom) : null;
  const until = data.validUntil ? new Date(data.validUntil) : null;
  return { from, until };
}

export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  try {
    await dbConnect();
    const docs = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({
      coupons: docs.map((c) => ({
        id: String(c._id),
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        maxRedemptions: c.maxRedemptions,
        redemptions: c.redemptions,
        minAmount: c.minAmount,
        validFrom: c.validFrom,
        validUntil: c.validUntil,
        isActive: c.isActive,
      })),
    });
  } catch (error) {
    console.error("[admin/coupons GET] failed:", error);
    return NextResponse.json({ error: "Could not load coupons." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user: admin, response } = await guardAdminApi();
  if (response) return response;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = couponSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  if (parsed.data.discountType === "PERCENT" && parsed.data.discountValue > 100) {
    return NextResponse.json(
      {
        error: "A percentage discount cannot exceed 100.",
        fields: { discountValue: "Maximum is 100 for a percentage." },
      },
      { status: 422 },
    );
  }

  const { from, until } = refineDates(parsed.data);
  if (from && until && until <= from) {
    return NextResponse.json(
      { error: "End date must be after the start date.", fields: { validUntil: "Must be later." } },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const created = await Coupon.create({
      ...parsed.data,
      validFrom: from,
      validUntil: until,
      createdBy: admin!.id,
    });
    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That code already exists.", fields: { code: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/coupons POST] failed:", error);
    return NextResponse.json({ error: "Could not create the coupon." }, { status: 500 });
  }
}
