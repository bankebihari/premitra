import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";

export const runtime = "nodejs";

const schema = z.object({
  attemptId: z.string().min(1),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(0).max(5).nullable(),
        markedForReview: z.boolean().default(false),
        /*
          Seconds the student spent on this question, measured by the player.
          Capped: the clock is client-side, so a tab left open overnight — or a
          doctored payload — must not be able to claim four hours on one
          question and poison the "you vs the topper" comparison.
        */
        timeSpentSec: z.number().int().min(0).max(36_000).default(0),
      }),
    )
    .max(300),
});

/** Autosave. Called as the student works, so it must be cheap and idempotent. */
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
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid answers." }, { status: 422 });
  }

  const { attemptId, answers } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(attemptId)) {
    return NextResponse.json({ error: "Unknown attempt." }, { status: 404 });
  }

  try {
    await dbConnect();

    const attempt = await Attempt.findOne({
      _id: attemptId,
      userId: session.user.id,
      status: "IN_PROGRESS",
    }).select("expiresAt");

    if (!attempt) {
      return NextResponse.json(
        { error: "This attempt is already submitted." },
        { status: 409 },
      );
    }

    // Refuse writes past the deadline so a paused tab cannot save late answers.
    if (attempt.expiresAt <= new Date()) {
      return NextResponse.json(
        { error: "Time is up.", expired: true },
        { status: 409 },
      );
    }

    await Attempt.updateOne(
      { _id: attemptId },
      {
        $set: {
          answers: answers
            .filter((a) => mongoose.Types.ObjectId.isValid(a.questionId))
            .map((a) => ({
              questionId: new mongoose.Types.ObjectId(a.questionId),
              selectedIndex: a.selectedIndex,
              markedForReview: a.markedForReview,
              timeSpentSec: a.timeSpentSec,
            })),
        },
      },
    );

    return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (error) {
    console.error("[attempt/save] failed:", error);
    return NextResponse.json({ error: "Could not save." }, { status: 500 });
  }
}
