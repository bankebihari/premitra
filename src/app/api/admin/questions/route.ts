import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { Question } from "@/models/Question";
import { Test } from "@/models/Test";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export const questionSchema = z.object({
  testId: z.string().min(1),
  text: z.string().trim().min(3, "Question text is required"),
  textHi: z.string().trim().optional().default(""),
  options: z
    .array(z.string().trim().min(1, "Options cannot be blank"))
    .min(2, "At least 2 options")
    .max(6),
  correctIndex: z.coerce.number().int().min(0),
  explanation: z.string().trim().optional().default(""),
  /*
    http(s) only. A javascript: or data: URL pasted here would become a live
    link on the result page for every student who opens it.
  */
  videoUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https?:\/\//i.test(v), {
      message: "Use a full http:// or https:// link.",
    })
    .optional()
    .default(""),
  subject: z.string().trim().optional().default(""),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
});

/** Recomputes the denormalised counter after any write. */
export async function syncQuestionCount(testId: mongoose.Types.ObjectId | string) {
  const count = await Question.countDocuments({ testId });
  await Test.updateOne({ _id: testId }, { $set: { questionCount: count } });
  return count;
}

export async function GET(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const testId = new URL(request.url).searchParams.get("testId");
  if (!testId || !mongoose.Types.ObjectId.isValid(testId)) {
    return NextResponse.json({ error: "Choose a test first." }, { status: 400 });
  }

  try {
    await dbConnect();
    const questions = await Question.find({ testId }).sort({ order: 1, createdAt: 1 }).lean();

    return NextResponse.json({
      questions: questions.map((q) => ({
        id: String(q._id),
        text: q.text,
        textHi: q.textHi,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        videoUrl: q.videoUrl ?? "",
        subject: q.subject,
        difficulty: q.difficulty,
        order: q.order,
      })),
    });
  } catch (error) {
    console.error("[admin/questions GET] failed:", error);
    return NextResponse.json({ error: "Could not load questions." }, { status: 500 });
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

  const parsed = questionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  const data = parsed.data;
  if (data.correctIndex >= data.options.length) {
    return NextResponse.json(
      {
        error: "The correct answer must be one of the options.",
        fields: { correctIndex: "Pick one of the options above." },
      },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const test = await Test.findById(data.testId).select("seriesId").lean();
    if (!test) return NextResponse.json({ error: "Unknown test." }, { status: 404 });

    const last = await Question.findOne({ testId: data.testId })
      .sort({ order: -1 })
      .select("order")
      .lean();

    await Question.create({
      ...data,
      seriesId: test.seriesId,
      order: (last?.order ?? 0) + 1,
    });

    const count = await syncQuestionCount(data.testId);
    return NextResponse.json({ ok: true, questionCount: count }, { status: 201 });
  } catch (error) {
    console.error("[admin/questions POST] failed:", error);
    return NextResponse.json({ error: "Could not save the question." }, { status: 500 });
  }
}
