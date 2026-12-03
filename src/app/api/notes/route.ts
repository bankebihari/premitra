import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { QuestionNote } from "@/models/QuestionNote";
import { Question } from "@/models/Question";

export const runtime = "nodejs";

const schema = z.object({
  questionId: z.string().min(1),
  body: z.string().max(2000),
});

/** Writes a student's note on a question. An empty body deletes it. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.questionId)) {
    return NextResponse.json({ error: "Could not save that note." }, { status: 422 });
  }

  const body = parsed.data.body.trim();

  try {
    await dbConnect();

    const question = await Question.findById(parsed.data.questionId)
      .select("testId")
      .lean();
    if (!question) {
      return NextResponse.json({ error: "Unknown question." }, { status: 404 });
    }

    if (body === "") {
      // Clearing the box removes the note rather than storing an empty one, so
      // the saved page does not fill up with blank cards.
      await QuestionNote.deleteOne({
        userId: session.user.id,
        questionId: question._id,
      });
      return NextResponse.json({ ok: true, body: "" });
    }

    await QuestionNote.findOneAndUpdate(
      { userId: session.user.id, questionId: question._id },
      { $set: { body, testId: question.testId } },
      { upsert: true },
    );

    return NextResponse.json({ ok: true, body });
  } catch (error) {
    console.error("[notes POST] failed:", error);
    return NextResponse.json({ error: "Could not save that note." }, { status: 500 });
  }
}
