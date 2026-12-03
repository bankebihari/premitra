import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Series } from "@/models/Series";
import { Exam } from "@/models/Exam";
import { Test } from "@/models/Test";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const seriesSchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(140),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,60}$/, "Lowercase letters, numbers and hyphens only"),
  exam: z.string().trim().max(140).optional().default(""),
  /*
    Empty string means "not linked to an exam". It is normalised to null
    rather than stored as "", because an ObjectId field cannot hold "" and a
    cast error here would reject the whole form with an unhelpful message.
  */
  examId: z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || mongoose.Types.ObjectId.isValid(v), {
      message: "Pick an exam from the list.",
    }),
  summary: z.string().trim().max(400).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  language: z.string().trim().max(40).optional().default("English"),
  isPublished: z.boolean().default(false),
  order: z.coerce.number().int().default(0),
});

export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  try {
    await dbConnect();
    const series = await Series.find({}).sort({ order: 1 }).lean();

    // One grouped count query rather than one per series.
    const counts = await Test.aggregate<{
      _id: unknown;
      tests: number;
      questions: number;
    }>([
      {
        $group: {
          _id: "$seriesId",
          tests: { $sum: 1 },
          questions: { $sum: "$questionCount" },
        },
      },
    ]);
    const countBySeries = new Map(counts.map((c) => [String(c._id), c]));

    // Sent with the list so the editor can offer a real exam picker rather
    // than asking an admin to remember an id.
    const exams = await Exam.find({}).sort({ order: 1 }).select("name shortName").lean();

    return NextResponse.json({
      exams: exams.map((e) => ({ id: String(e._id), name: e.shortName || e.name })),
      series: series.map((s) => ({
        id: String(s._id),
        title: s.title,
        slug: s.slug,
        exam: s.exam,
        examId: s.examId ? String(s.examId) : "",
        summary: s.summary,
        description: s.description,
        language: s.language,
        isPublished: s.isPublished,
        order: s.order,
        testCount: countBySeries.get(String(s._id))?.tests ?? 0,
        questionCount: countBySeries.get(String(s._id))?.questions ?? 0,
      })),
    });
  } catch (error) {
    console.error("[admin/series GET] failed:", error);
    return NextResponse.json({ error: "Could not load series." }, { status: 500 });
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

  const parsed = seriesSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const created = await Series.create(parsed.data);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That slug is already used.", fields: { slug: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/series POST] failed:", error);
    return NextResponse.json({ error: "Could not create the series." }, { status: 500 });
  }
}
