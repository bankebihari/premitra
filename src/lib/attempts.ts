import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Question } from "@/models/Question";
import { stampRank } from "@/lib/ranking";
import { recordStreakDay } from "@/lib/daily";
import { Test } from "@/models/Test";
import { getAccessState } from "@/lib/access";

export type TestGate =
  | { ok: true; test: NonNullable<Awaited<ReturnType<typeof loadTest>>> }
  | { ok: false; reason: "NOT_FOUND" | "LOCKED" | "EMPTY" | "UNANSWERED" };

/** Questions in this test that nobody has marked a correct option for. */
export async function countUnansweredQuestions(testId: string) {
  return Question.countDocuments({
    testId,
    $or: [{ correctIndex: null }, { correctIndex: { $exists: false } }],
  });
}

async function loadTest(testId: string) {
  if (!mongoose.Types.ObjectId.isValid(testId)) return null;
  return Test.findById(testId).lean();
}

/**
 * Decides whether a user may open a test.
 * Free tests are open to any signed-in account; everything else needs an
 * active subscription. Admins bypass both so they can proof-read content.
 */
export async function gateTest(
  testId: string,
  userId: string,
  role: string,
): Promise<TestGate> {
  await dbConnect();
  const test = await loadTest(testId);

  if (!test || !test.isPublished) return { ok: false, reason: "NOT_FOUND" };
  if (test.questionCount === 0) return { ok: false, reason: "EMPTY" };

  /*
    Questions imported from a paper with no answer key sit here with a null
    correctIndex. Serving them would mark the student wrong whatever they
    pick, so the whole test is withheld until every answer is set. Checked
    here rather than only at publish time, because a question can be added
    to an already-published test.
  */
  const unmarked = await countUnansweredQuestions(testId);
  if (unmarked > 0) return { ok: false, reason: "UNANSWERED" };

  if (role === "ADMIN" || test.isFree) return { ok: true, test };

  const access = await getAccessState(userId, String(test.seriesId));
  if (!access.hasAccess) return { ok: false, reason: "LOCKED" };

  return { ok: true, test };
}

/**
 * Returns the in-progress attempt for this test, or creates one.
 *
 * `expiresAt` is stamped once at creation from the server clock. Reloading the
 * page, opening a second tab, or editing local state cannot buy extra time.
 */
export async function startOrResumeAttempt(
  userId: string,
  test: {
    _id: mongoose.Types.ObjectId;
    seriesId: mongoose.Types.ObjectId;
    durationMinutes: number;
  },
) {
  await dbConnect();
  const now = new Date();

  const existing = await Attempt.findOne({
    userId,
    testId: test._id,
    status: "IN_PROGRESS",
  });

  if (existing) {
    // Ran out of time while they were away — close it rather than reopening.
    if (existing.expiresAt <= now) {
      await submitAttempt(String(existing._id), userId, true);
      return { attempt: null, expired: true as const };
    }
    return { attempt: existing, expired: false as const };
  }

  const created = await Attempt.create({
    userId,
    testId: test._id,
    seriesId: test.seriesId,
    answers: [],
    startedAt: now,
    expiresAt: new Date(now.getTime() + test.durationMinutes * 60_000),
    status: "IN_PROGRESS",
  });

  return { attempt: created, expired: false as const };
}

export type SubmitResult =
  | { ok: true; attemptId: string }
  | { ok: false; error: string };

/**
 * Scores an attempt from the database's own copy of the questions.
 * The client sends only which option was selected — never whether it was right.
 */
export async function submitAttempt(
  attemptId: string,
  userId: string,
  auto = false,
): Promise<SubmitResult> {
  await dbConnect();

  // Atomic claim: a manual submit racing the auto-submit timer must not score
  // the same attempt twice.
  const attempt = await Attempt.findOneAndUpdate(
    { _id: attemptId, userId, status: "IN_PROGRESS" },
    { $set: { status: "SUBMITTED", submittedAt: new Date(), autoSubmitted: auto } },
    { new: true },
  );

  if (!attempt) {
    const already = await Attempt.findOne({ _id: attemptId, userId }).select("status").lean();
    if (already) return { ok: true, attemptId };
    return { ok: false, error: "Attempt not found." };
  }

  /*
    A test attempt reads its questions from the test. A practice run or daily
    quiz has no test, so it carries its own list — snapshotted when it started,
    which also means a question added to the pool mid-attempt is not suddenly
    counted against the student.
  */
  const fromOwnList = attempt.questionIds.length > 0;

  const [test, questions] = await Promise.all([
    attempt.testId ? Test.findById(attempt.testId).lean() : null,
    fromOwnList
      ? Question.find({ _id: { $in: attempt.questionIds } }).lean()
      : Question.find({ testId: attempt.testId }).sort({ order: 1 }).lean(),
  ]);

  // Practice is marked one mark a question with no penalty: it is for finding
  // out what you know, not for simulating the paper's arithmetic.
  const marksPerQuestion = test?.marksPerQuestion ?? 1;
  const negativeMarks = test?.negativeMarks ?? 0;

  const selectedByQuestion = new Map(
    attempt.answers.map((a) => [String(a.questionId), a.selectedIndex]),
  );

  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  const bySubject = new Map<
    string,
    { subject: string; total: number; correct: number; wrong: number; skipped: number }
  >();

  for (const question of questions) {
    const subject = question.subject || "Untagged";
    const bucket = bySubject.get(subject) ?? {
      subject,
      total: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
    };
    bucket.total += 1;

    const selected = selectedByQuestion.get(String(question._id));

    if (selected === null || selected === undefined) {
      unattemptedCount += 1;
      bucket.skipped += 1;
    } else if (selected === question.correctIndex) {
      correctCount += 1;
      bucket.correct += 1;
    } else {
      wrongCount += 1;
      bucket.wrong += 1;
    }

    bySubject.set(subject, bucket);
  }

  const totalMarks = questions.length * marksPerQuestion;
  // Floor at zero: a negative total is confusing and, with no negative marking
  // on this paper, impossible anyway.
  const score = Math.max(
    0,
    correctCount * marksPerQuestion - wrongCount * negativeMarks,
  );

  const totalTimeSec = attempt.answers.reduce((n, a) => n + (a.timeSpentSec ?? 0), 0);
  const finalScore = Math.round(score * 100) / 100;

  await Attempt.updateOne(
    { _id: attempt._id },
    {
      $set: {
        totalTimeSec,
        score: finalScore,
        totalMarks,
        correctCount,
        wrongCount,
        unattemptedCount,
        percentage: totalMarks > 0 ? Math.round((score / totalMarks) * 10000) / 100 : 0,
        subjectStats: [...bySubject.values()],
      },
    },
  );

  /*
    Rank is stamped here, after the score is written, because the ranking
    aggregation reads the stored score. A practice run or the daily quiz is
    never ranked — only a real test attempt belongs on a leaderboard.

    A failure here must not lose the submission: the paper is scored and saved
    either way, and the result page re-stamps the rank when it notices the
    field has grown.
  */
  if (attempt.mode === "TEST" && attempt.testId) {
    try {
      await stampRank(attempt._id, attempt.testId, finalScore);
    } catch (error) {
      console.error("[attempts] could not stamp rank:", error);
    }
  }

  /*
    The streak is advanced here rather than in the route that opened the quiz,
    because a quiz that was started but never finished should not count as a
    day done. As with the rank, a failure must not lose the submission.
  */
  if (attempt.mode === "DAILY") {
    try {
      await recordStreakDay(userId);
    } catch (error) {
      console.error("[attempts] could not record the streak:", error);
    }
  }

  return { ok: true, attemptId: String(attempt._id) };
}
