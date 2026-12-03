import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Question } from "@/models/Question";
import { Test } from "@/models/Test";
import { guardAdminApi } from "@/lib/session";
import { buildTemplateCsv, parseQuestionFile } from "@/lib/questionImport";
import { getSubjectOptions } from "@/lib/syllabus";
import { syncQuestionCount } from "../route";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;

/** GET — download the starter CSV. */
export async function GET() {
  const { response } = await guardAdminApi();
  if (response) return response;

  const options = await getSubjectOptions();
  return new NextResponse(buildTemplateCsv(options.map((o) => o.id)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="question-import-template.csv"',
    },
  });
}

/**
 * POST — two-phase import.
 *   mode=preview  parse and validate only, write nothing
 *   mode=commit   insert the valid rows
 * The preview step exists so nobody discovers a broken column mapping after
 * 500 rows are already in the database.
 */
export async function POST(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const testId = String(form.get("testId") ?? "");
  const mode = String(form.get("mode") ?? "preview");
  const replace = String(form.get("replace") ?? "") === "true";
  const dropHindi = String(form.get("dropHindi") ?? "") === "true";
  const file = form.get("file");

  if (!mongoose.Types.ObjectId.isValid(testId)) {
    return NextResponse.json({ error: "Choose a test first." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Attach a CSV, Excel or PDF file." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File must be 5 MB or smaller." }, { status: 413 });
  }

  // Subjects live in the database now, so the valid ids are read per import.
  const subjectOptions = await getSubjectOptions();
  const parsed = await parseQuestionFile(
    file,
    new Set(subjectOptions.map((o) => o.id)),
    { dropHindi },
  );
  if ("fatal" in parsed) {
    return NextResponse.json({ error: parsed.fatal }, { status: 422 });
  }

  if (mode === "preview") {
    return NextResponse.json({
      ok: true,
      mode: "preview",
      totalRows: parsed.totalRows,
      validCount: parsed.questions.length,
      needsAnswer: parsed.needsAnswer,
      errorCount: parsed.errors.length,
      warnings: parsed.warnings,
      hindiLooksBroken: parsed.hindiLooksBroken,
      // Enough to eyeball the column mapping without shipping the whole file back.
      sample: parsed.questions.slice(0, 5),
      errors: parsed.errors.slice(0, 50),
    });
  }

  if (parsed.questions.length === 0) {
    return NextResponse.json(
      { error: "Nothing valid to import. Fix the errors and try again." },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const test = await Test.findById(testId).select("seriesId").lean();
    if (!test) return NextResponse.json({ error: "Unknown test." }, { status: 404 });

    if (replace) {
      await Question.deleteMany({ testId });
    }

    const last = replace
      ? null
      : await Question.findOne({ testId }).sort({ order: -1 }).select("order").lean();
    let order = last?.order ?? 0;

    const docs = parsed.questions.map((q) => {
      order += 1;
      return {
        testId,
        seriesId: test.seriesId,
        text: q.text,
        textHi: q.textHi,
        options: q.options,
        optionsHi: q.optionsHi,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        subject: q.subject,
        difficulty: q.difficulty,
        order,
      };
    });

    await Question.insertMany(docs, { ordered: false });
    const count = await syncQuestionCount(testId);

    return NextResponse.json({
      ok: true,
      mode: "commit",
      imported: docs.length,
      skipped: parsed.errors.length,
      warnings: parsed.warnings,
      needsAnswer: parsed.needsAnswer,
      questionCount: count,
    });
  } catch (error) {
    console.error("[admin/questions/import] failed:", error);
    return NextResponse.json(
      { error: "Import failed partway through. Check the question list before retrying." },
      { status: 500 },
    );
  }
}
