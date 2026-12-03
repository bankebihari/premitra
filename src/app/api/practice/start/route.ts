import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Question } from "@/models/Question";
import { Series } from "@/models/Series";
import { getAccessState } from "@/lib/access";

export const runtime = "nodejs";

const schema = z.object({
  subject: z.string().trim().max(80).default(""),
  size: z.coerce.number().int().min(5).max(50).default(20),
});

/**
 * Builds an untimed practice set from the questions a student can already see,
 * and opens an attempt for it.
 *
 * A practice set has no test behind it, so the questions chosen are written
 * onto the attempt. That fixes the set at the moment it starts: a question
 * added, edited or deleted while the student is working cannot change what
 * they are being marked on.
 */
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
    return NextResponse.json({ error: "Invalid practice settings." }, { status: 422 });
  }

  try {
    await dbConnect();

    const access = await getAccessState(session.user.id);
    const isAdmin = session.user.role === "ADMIN";
    if (!access.hasAccess && !isAdmin) {
      return NextResponse.json(
        { error: "Practice is part of a subscription." },
        { status: 403 },
      );
    }

    // Only published series: a draft is not finished content and should not be
    // drilled before an admin has decided it is ready.
    const published = await Series.find({ isPublished: true }).select("_id").lean();
    const seriesIds = published.map((s) => s._id);

    const match: Record<string, unknown> = {
      seriesId: { $in: seriesIds },
      // A question with no marked answer cannot be scored, so it is left out.
      correctIndex: { $ne: null },
    };
    if (parsed.data.subject) match.subject = parsed.data.subject;

    /*
      $sample, not skip/limit on a sorted list: a student who practises the
      same subject twice should not be handed the same twenty questions in the
      same order both times.
    */
    const picked = await Question.aggregate<{ _id: mongoose.Types.ObjectId }>([
      { $match: match },
      { $sample: { size: parsed.data.size } },
      { $project: { _id: 1 } },
    ]);

    if (picked.length === 0) {
      return NextResponse.json(
        {
          error: parsed.data.subject
            ? "There are no questions tagged with that subject yet."
            : "There are no questions to practise yet.",
        },
        { status: 404 },
      );
    }

    const now = new Date();
    const attempt = await Attempt.create({
      userId: session.user.id,
      testId: null,
      seriesId: null,
      mode: "PRACTICE",
      subjectTag: parsed.data.subject,
      questionIds: picked.map((p) => p._id),
      answers: [],
      startedAt: now,
      /*
        Practice is untimed, but the schema needs a deadline and an abandoned
        attempt should not stay open for ever. A day is long enough that nobody
        running through twenty questions will ever meet it.
      */
      expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      status: "IN_PROGRESS",
    });

    return NextResponse.json({ ok: true, attemptId: String(attempt._id) }, { status: 201 });
  } catch (error) {
    console.error("[practice/start] failed:", error);
    return NextResponse.json({ error: "Could not start practice." }, { status: 500 });
  }
}
