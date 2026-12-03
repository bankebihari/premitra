import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { getTodaysQuiz, indiaDay } from "@/lib/daily";

export const runtime = "nodejs";

/** Opens today's quiz, or hands back the attempt already in progress. */
export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  try {
    await dbConnect();

    const day = indiaDay();
    const dayStart = new Date(`${day}T00:00:00+05:30`);

    // One quiz a day: a second tap reopens the same attempt rather than
    // starting a fresh one and letting the day be farmed for a better score.
    const existing = await Attempt.findOne({
      userId: session.user.id,
      mode: "DAILY",
      startedAt: { $gte: dayStart },
    }).select("_id status");

    if (existing) {
      return NextResponse.json({
        ok: true,
        attemptId: String(existing._id),
        alreadySubmitted: existing.status === "SUBMITTED",
      });
    }

    const quiz = await getTodaysQuiz();
    if (!quiz || quiz.questionIds.length === 0) {
      return NextResponse.json(
        { error: "There is no quiz today — no questions are published yet." },
        { status: 404 },
      );
    }

    const now = new Date();
    const attempt = await Attempt.create({
      userId: session.user.id,
      testId: null,
      seriesId: null,
      mode: "DAILY",
      subjectTag: "",
      questionIds: quiz.questionIds,
      answers: [],
      startedAt: now,
      // Untimed, but it expires with the day it belongs to.
      expiresAt: new Date(dayStart.getTime() + 24 * 60 * 60 * 1000),
      status: "IN_PROGRESS",
    });

    return NextResponse.json(
      { ok: true, attemptId: String(attempt._id), alreadySubmitted: false },
      { status: 201 },
    );
  } catch (error) {
    console.error("[daily/start] failed:", error);
    return NextResponse.json({ error: "Could not open today's quiz." }, { status: 500 });
  }
}
