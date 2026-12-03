import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Exam } from "@/models/Exam";
import { ExamPart } from "@/models/ExamPart";
import { ExamSubject } from "@/models/ExamSubject";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const examSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(160),
  shortName: z.string().trim().max(60).optional().default(""),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,60}$/, "Lowercase letters, numbers and hyphens only"),
  authority: z.string().trim().max(120).optional().default(""),
  intro: z.string().trim().max(2000).optional().default(""),
  caveat: z.string().trim().max(2000).optional().default(""),
  paperLabels: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  isPublished: z.boolean().default(false),
  order: z.coerce.number().int().default(0),
});

/**
 * Everything the syllabus admin screen needs, in one request: the exams, their
 * parts and their subjects. Three round trips to paint one page is worse than
 * one slightly larger payload.
 */
export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  try {
    await dbConnect();

    const exams = await Exam.find({}).sort({ order: 1, createdAt: 1 }).lean();
    const examIds = exams.map((e) => e._id);

    const [parts, subjects] = await Promise.all([
      ExamPart.find({ examId: { $in: examIds } })
        .sort({ order: 1, createdAt: 1 })
        .lean(),
      ExamSubject.find({ examId: { $in: examIds } })
        .sort({ order: 1, createdAt: 1 })
        .lean(),
    ]);

    return NextResponse.json({
      exams: exams.map((e) => ({
        id: String(e._id),
        name: e.name,
        shortName: e.shortName,
        slug: e.slug,
        authority: e.authority,
        intro: e.intro,
        caveat: e.caveat,
        paperLabels: e.paperLabels ?? [],
        isPublished: e.isPublished,
        order: e.order,
      })),
      parts: parts.map((p) => ({
        id: String(p._id),
        examId: String(p.examId),
        part: p.part,
        name: p.name,
        slug: p.slug,
        questions: p.questions,
        marks: p.marks,
        nature: p.nature,
        scoring: p.scoring,
        isCore: p.isCore,
        blurb: p.blurb,
        topics: p.topics ?? [],
        order: p.order,
      })),
      subjects: subjects.map((s) => ({
        id: String(s._id),
        examId: String(s.examId),
        name: s.name,
        slug: s.slug,
        paperCounts: (s.paperCounts ?? []).map((c) => ({
          label: c.label,
          questions: c.questions ?? null,
        })),
        trend: s.trend,
        blurb: s.blurb,
        topics: s.topics ?? [],
        order: s.order,
      })),
    });
  } catch (error) {
    console.error("[admin/exams GET] failed:", error);
    return NextResponse.json({ error: "Could not load exams." }, { status: 500 });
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

  const parsed = examSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const created = await Exam.create(parsed.data);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That slug is already used.", fields: { slug: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/exams POST] failed:", error);
    return NextResponse.json({ error: "Could not create the exam." }, { status: 500 });
  }
}
