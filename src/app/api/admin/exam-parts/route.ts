import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { ExamPart } from "@/models/ExamPart";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const examPartSchema = z.object({
  examId: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), "Pick an exam"),
  part: z.string().trim().max(40).optional().default(""),
  name: z.string().trim().min(2, "Name is required").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,60}$/, "Lowercase letters, numbers and hyphens only"),
  questions: z.coerce.number().int().min(0, "Cannot be negative").default(0),
  marks: z.coerce.number().int().min(0, "Cannot be negative").default(0),
  nature: z.string().trim().max(60).optional().default(""),
  scoring: z.boolean().default(true),
  isCore: z.boolean().default(false),
  blurb: z.string().trim().max(1000).optional().default(""),
  topics: z.array(z.string().trim().min(1)).max(100).default([]),
  order: z.coerce.number().int().default(0),
});

/**
 * Only one part per exam can be the core. Subject weightage is a percentage of
 * that part, so two of them would make every percentage on the site ambiguous.
 */
async function clearOtherCores(examId: string, keepId?: string) {
  await ExamPart.updateMany(
    { examId, isCore: true, ...(keepId ? { _id: { $ne: keepId } } : {}) },
    { $set: { isCore: false } },
  );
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

  const parsed = examPartSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const created = await ExamPart.create(parsed.data);
    if (parsed.data.isCore) {
      await clearOtherCores(parsed.data.examId, String(created._id));
    }

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        {
          error: "That slug is already used in this exam.",
          fields: { slug: "Already in use." },
        },
        { status: 409 },
      );
    }
    console.error("[admin/exam-parts POST] failed:", error);
    return NextResponse.json({ error: "Could not create the part." }, { status: 500 });
  }
}

export { clearOtherCores };
