import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { ExamSubject } from "@/models/ExamSubject";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const examSubjectSchema = z.object({
  examId: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), "Pick an exam"),
  name: z.string().trim().min(2, "Name is required").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,60}$/, "Lowercase letters, numbers and hyphens only"),
  paperCounts: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        /*
          null is not zero. It means the subject was absent from that paper's
          published breakdown, and the comparison table shows the difference.
        */
        questions: z.coerce.number().int().min(0).nullable().default(null),
      }),
    )
    .max(12)
    .default([]),
  trend: z.enum(["up", "down", "steady"]).default("steady"),
  blurb: z.string().trim().max(1000).optional().default(""),
  topics: z.array(z.string().trim().min(1)).max(200).default([]),
  order: z.coerce.number().int().default(0),
});

export async function POST(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = examSubjectSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const created = await ExamSubject.create(parsed.data);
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
    console.error("[admin/exam-subjects POST] failed:", error);
    return NextResponse.json({ error: "Could not create the subject." }, { status: 500 });
  }
}
