import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Question } from "@/models/Question";
import { gateTest, startOrResumeAttempt } from "@/lib/attempts";

export const runtime = "nodejs";

const GATE_MESSAGES = {
  NOT_FOUND: "That test is not available.",
  LOCKED: "Subscribe to unlock this test.",
  EMPTY: "This test has no questions yet.",
  UNANSWERED: "This test is still being prepared. Please try again shortly.",
} as const;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  let body: { testId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const gate = await gateTest(body.testId ?? "", session.user.id, session.user.role);
  if (!gate.ok) {
    return NextResponse.json(
      { error: GATE_MESSAGES[gate.reason] },
      { status: gate.reason === "LOCKED" ? 403 : 404 },
    );
  }

  try {
    await dbConnect();
    const { attempt, expired } = await startOrResumeAttempt(session.user.id, gate.test);

    if (expired || !attempt) {
      return NextResponse.json(
        { error: "Your previous attempt ran out of time and was submitted." },
        { status: 409 },
      );
    }

    /*
      correctIndex and explanation are deliberately excluded. The answer key
      never reaches the browser during an attempt — otherwise anyone could read
      it out of the network tab.
    */
    const questions = await Question.find({ testId: gate.test._id })
      .sort({ order: 1 })
      .select("text textHi options optionsHi subject")
      .lean();

    return NextResponse.json({
      ok: true,
      attempt: {
        id: String(attempt._id),
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        answers: attempt.answers.map((a) => ({
          questionId: String(a.questionId),
          selectedIndex: a.selectedIndex,
          markedForReview: a.markedForReview,
          timeSpentSec: a.timeSpentSec ?? 0,
        })),
      },
      test: {
        id: String(gate.test._id),
        title: gate.test.title,
        durationMinutes: gate.test.durationMinutes,
        marksPerQuestion: gate.test.marksPerQuestion,
        negativeMarks: gate.test.negativeMarks,
      },
      questions: questions.map((q) => ({
        id: String(q._id),
        text: q.text,
        textHi: q.textHi,
        options: q.options,
        optionsHi: q.optionsHi ?? [],
        subject: q.subject,
      })),
    });
  } catch (error) {
    console.error("[attempt/start] failed:", error);
    return NextResponse.json({ error: "Could not start the test." }, { status: 500 });
  }
}
