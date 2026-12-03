import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Series } from "@/models/Series";
import { Test } from "@/models/Test";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const testSchema = z.object({
  seriesId: z.string().min(1, "Choose a series"),
  title: z.string().trim().min(3, "Title is required").max(140),
  stage: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(1000).optional().default(""),
  durationMinutes: z.coerce.number().int().min(1, "At least 1 minute").max(600),
  marksPerQuestion: z.coerce.number().min(0).default(1),
  // BPSC TRE has no negative marking, so this defaults to 0.
  negativeMarks: z.coerce.number().min(0).default(0),
  isFree: z.boolean().default(false),
  isPreviousYear: z.boolean().optional().default(false),
  year: z.coerce.number().int().min(0).max(2100).optional().default(0),
  isPublished: z.boolean().default(true),
  order: z.coerce.number().int().default(0),
});

/** GET /api/admin/tests — every test, grouped by stage, for the question picker. */
export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  try {
    await dbConnect();
    const [series, tests] = await Promise.all([
      Series.find({}).sort({ order: 1 }).lean(),
      Test.find({}).sort({ order: 1 }).lean(),
    ]);

    const seriesById = new Map(series.map((s) => [String(s._id), s]));

    return NextResponse.json({
      tests: tests.map((t) => ({
        id: String(t._id),
        seriesId: String(t.seriesId),
        seriesTitle: seriesById.get(String(t.seriesId))?.title ?? "",
        title: t.title,
        stage: t.stage,
        description: t.description,
        durationMinutes: t.durationMinutes,
        marksPerQuestion: t.marksPerQuestion,
        negativeMarks: t.negativeMarks,
        isFree: t.isFree,
        isPreviousYear: t.isPreviousYear ?? false,
        year: t.year ?? 0,
        isPublished: t.isPublished,
        order: t.order,
        questionCount: t.questionCount,
      })),
      series: series.map((s) => ({
        id: String(s._id),
        title: s.title,
        slug: s.slug,
        isPublished: s.isPublished,
      })),
    });
  } catch (error) {
    console.error("[admin/tests GET] failed:", error);
    return NextResponse.json({ error: "Could not load tests." }, { status: 500 });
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

  const parsed = testSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const series = await Series.findById(parsed.data.seriesId).select("_id").lean();
    if (!series) {
      return NextResponse.json(
        { error: "Unknown series.", fields: { seriesId: "Choose a valid series." } },
        { status: 404 },
      );
    }

    // Append to the end of the series unless an order was given.
    let order = parsed.data.order;
    if (!order) {
      const last = await Test.findOne({ seriesId: parsed.data.seriesId })
        .sort({ order: -1 })
        .select("order")
        .lean();
      order = (last?.order ?? 0) + 1;
    }

    const created = await Test.create({ ...parsed.data, order, questionCount: 0 });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    console.error("[admin/tests POST] failed:", error);
    return NextResponse.json({ error: "Could not create the test." }, { status: 500 });
  }
}
