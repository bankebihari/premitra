import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Bookmark } from "@/models/Bookmark";
import { Question } from "@/models/Question";

export const runtime = "nodejs";

const schema = z.object({ questionId: z.string().min(1) });

/** Saves or unsaves a question. One call, so the button cannot get out of step. */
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
    return NextResponse.json({ error: "Unknown question." }, { status: 404 });
  }

  try {
    await dbConnect();

    /*
      The test and series are read from the question rather than taken from the
      request. A client could otherwise file a bookmark against a series the
      student has no access to, and the saved page would then show it.
    */
    const question = await Question.findById(parsed.data.questionId)
      .select("testId seriesId")
      .lean();

    if (!question) {
      return NextResponse.json({ error: "Unknown question." }, { status: 404 });
    }

    const existing = await Bookmark.findOneAndDelete({
      userId: session.user.id,
      questionId: question._id,
    });

    if (existing) return NextResponse.json({ ok: true, saved: false });

    await Bookmark.create({
      userId: session.user.id,
      questionId: question._id,
      testId: question.testId,
      seriesId: question.seriesId,
    });

    return NextResponse.json({ ok: true, saved: true });
  } catch (error) {
    // A racing double tap trips the unique index; the end state is still saved.
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json({ ok: true, saved: true });
    }
    console.error("[bookmarks POST] failed:", error);
    return NextResponse.json({ error: "Could not save that question." }, { status: 500 });
  }
}
