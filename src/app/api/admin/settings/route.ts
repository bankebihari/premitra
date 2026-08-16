import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Settings } from "@/models/Settings";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

const schema = z.object({
  brandName: z.string().trim().min(1, "Brand name is required").max(60),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, "Digits only, including country code (e.g. 916200957173)"),
  upiId: z.string().trim().max(80).optional().default(""),
  upiName: z.string().trim().max(80).optional().default(""),
  supportEmail: z.string().trim().email("Enter a valid email").or(z.literal("")),
  phoneDisplay: z.string().trim().max(30).optional().default(""),
  addressLine: z.string().trim().max(120).optional().default(""),
});

export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  try {
    await dbConnect();
    const doc = await Settings.findOne({ key: "site" }).lean();
    return NextResponse.json({
      settings: {
        brandName: doc?.brandName ?? "",
        whatsappNumber: doc?.whatsappNumber ?? "",
        upiId: doc?.upiId ?? "",
        upiName: doc?.upiName ?? "",
        supportEmail: doc?.supportEmail ?? "",
        phoneDisplay: doc?.phoneDisplay ?? "",
        addressLine: doc?.addressLine ?? "",
      },
    });
  } catch (error) {
    console.error("[admin/settings GET] failed:", error);
    return NextResponse.json({ error: "Could not load settings." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    await Settings.updateOne({ key: "site" }, { $set: parsed.data }, { upsert: true });

    // These values appear on cached marketing pages, so drop their cache now
    // rather than making the admin wait out the revalidate window.
    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true, settings: parsed.data });
  } catch (error) {
    console.error("[admin/settings PUT] failed:", error);
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
