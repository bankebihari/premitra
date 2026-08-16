import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Plan } from "@/models/Plan";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const planSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/, "Lowercase letters, numbers and hyphens only"),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  mrp: z.coerce.number().min(0).default(0),
  durationDays: z.coerce.number().int().min(1, "Duration must be at least 1 day"),
  tagline: z.string().trim().max(120).optional().default(""),
  features: z.array(z.string().trim().min(1)).default([]),
  popular: z.boolean().default(false),
  allAccess: z.boolean().default(true),
  isActive: z.boolean().default(true),
  order: z.coerce.number().int().default(0),
});

export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  try {
    await dbConnect();
    const docs = await Plan.find({}).sort({ order: 1, price: 1 }).lean();
    return NextResponse.json({
      plans: docs.map((p) => ({
        id: String(p._id),
        name: p.name,
        slug: p.slug,
        price: p.price,
        mrp: p.mrp,
        durationDays: p.durationDays,
        tagline: p.tagline,
        features: p.features,
        popular: p.popular,
        allAccess: p.allAccess,
        isActive: p.isActive,
        order: p.order,
      })),
    });
  } catch (error) {
    console.error("[admin/plans GET] failed:", error);
    return NextResponse.json({ error: "Could not load plans." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = planSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  if (parsed.data.mrp > 0 && parsed.data.mrp < parsed.data.price) {
    return NextResponse.json(
      {
        error: "MRP cannot be lower than the price.",
        fields: { mrp: "Must be at least the selling price, or 0 for no discount." },
      },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const created = await Plan.create(parsed.data);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That slug is already used.", fields: { slug: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/plans POST] failed:", error);
    return NextResponse.json({ error: "Could not create the plan." }, { status: 500 });
  }
}
