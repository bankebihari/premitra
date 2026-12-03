import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Test } from "@/models/Test";

/**
 * What a student has actually learned about themselves, across every attempt.
 *
 * The per-attempt result page answers "how did that one go". This answers "am
 * I getting better, and at what" — which is the report the pricing page sells
 * and the only reason to keep attempting tests on the same platform.
 *
 * Everything is derived from the `subjectStats` already snapshotted on each
 * attempt. That matters: a question edited or deleted later cannot rewrite a
 * student's history, because the history does not read the questions.
 */

export type SubjectPerformance = {
  subject: string;
  attempts: number;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Correct as a share of the questions seen, 0–100. */
  accuracy: number;
  /**
   * Accuracy in the more recent half of attempts minus the earlier half.
   * null when there are too few attempts to say anything honest.
   */
  delta: number | null;
};

export type AttemptPoint = {
  attemptId: string;
  testId: string;
  title: string;
  percentage: number;
  score: number;
  totalMarks: number;
  rank: number | null;
  totalCandidates: number;
  submittedAt: Date;
};

export type Performance = {
  testsTaken: number;
  distinctTests: number;
  averagePercentage: number;
  bestPercentage: number;
  totalQuestions: number;
  totalCorrect: number;
  overallAccuracy: number;
  totalTimeSec: number;
  timeline: AttemptPoint[];
  subjects: SubjectPerformance[];
  strongest: SubjectPerformance | null;
  weakest: SubjectPerformance | null;
  improving: SubjectPerformance | null;
  sliding: SubjectPerformance | null;
};

const EMPTY: Performance = {
  testsTaken: 0,
  distinctTests: 0,
  averagePercentage: 0,
  bestPercentage: 0,
  totalQuestions: 0,
  totalCorrect: 0,
  overallAccuracy: 0,
  totalTimeSec: 0,
  timeline: [],
  subjects: [],
  strongest: null,
  weakest: null,
  improving: null,
  sliding: null,
};

/**
 * `delta` compares the recent half of a subject's attempts against the earlier
 * half. Fewer than this many attempts and the comparison is one test against
 * one test, which is noise dressed up as a trend.
 */
const MIN_ATTEMPTS_FOR_TREND = 4;

export async function getPerformance(userId: string): Promise<Performance> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return EMPTY;

  await dbConnect();

  /*
    Practice and the daily quiz are deliberately excluded. Drilling one weak
    subject would otherwise drag the overall accuracy down and make a student
    who is working hard look like one who is getting worse.
  */
  const attempts = await Attempt.find({
    userId,
    status: "SUBMITTED",
    mode: "TEST",
  })
    .sort({ submittedAt: 1 })
    .lean();

  if (attempts.length === 0) return EMPTY;

  const testIds = [...new Set(attempts.map((a) => String(a.testId)))];
  const tests = await Test.find({ _id: { $in: testIds } })
    .select("title")
    .lean();
  const titleById = new Map(tests.map((t) => [String(t._id), t.title]));

  const timeline: AttemptPoint[] = attempts.map((a) => ({
    attemptId: String(a._id),
    testId: String(a.testId),
    title: titleById.get(String(a.testId)) ?? "Test",
    percentage: a.percentage,
    score: a.score,
    totalMarks: a.totalMarks,
    rank: a.rank ?? null,
    totalCandidates: a.totalCandidates ?? 0,
    submittedAt: a.submittedAt ?? a.createdAt,
  }));

  // Per subject, in attempt order, so the trend can split early from recent.
  const history = new Map<string, { correct: number; total: number }[]>();
  const totals = new Map<
    string,
    { total: number; correct: number; wrong: number; skipped: number; attempts: number }
  >();

  for (const attempt of attempts) {
    for (const row of attempt.subjectStats) {
      const subject = row.subject || "Untagged";

      const bucket = totals.get(subject) ?? {
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        attempts: 0,
      };
      bucket.total += row.total;
      bucket.correct += row.correct;
      bucket.wrong += row.wrong;
      bucket.skipped += row.skipped;
      bucket.attempts += 1;
      totals.set(subject, bucket);

      const series = history.get(subject) ?? [];
      series.push({ correct: row.correct, total: row.total });
      history.set(subject, series);
    }
  }

  const subjects: SubjectPerformance[] = [...totals.entries()]
    .map(([subject, b]) => ({
      subject,
      attempts: b.attempts,
      total: b.total,
      correct: b.correct,
      wrong: b.wrong,
      skipped: b.skipped,
      accuracy: b.total > 0 ? Math.round((b.correct / b.total) * 1000) / 10 : 0,
      delta: trendFor(history.get(subject) ?? []),
    }))
    .sort((a, b) => b.total - a.total);

  const totalQuestions = subjects.reduce((n, s) => n + s.total, 0);
  const totalCorrect = subjects.reduce((n, s) => n + s.correct, 0);

  /*
    A subject is only called strongest or weakest once it has been seen enough
    times to mean something. Naming a subject on the strength of three
    questions would send a student off to revise the wrong thing.
  */
  const rankable = subjects.filter((s) => s.total >= 5 && s.subject !== "Untagged");
  const byAccuracy = [...rankable].sort((a, b) => b.accuracy - a.accuracy);
  const withTrend = rankable.filter((s) => s.delta !== null);
  const byTrend = [...withTrend].sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0));

  const percentages = attempts.map((a) => a.percentage);

  return {
    testsTaken: attempts.length,
    distinctTests: testIds.length,
    averagePercentage:
      Math.round((percentages.reduce((n, p) => n + p, 0) / attempts.length) * 10) / 10,
    bestPercentage: Math.max(...percentages),
    totalQuestions,
    totalCorrect,
    overallAccuracy:
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 1000) / 10 : 0,
    totalTimeSec: attempts.reduce((n, a) => n + (a.totalTimeSec ?? 0), 0),
    timeline,
    subjects,
    strongest: byAccuracy[0] ?? null,
    weakest: byAccuracy.length > 1 ? byAccuracy[byAccuracy.length - 1] : null,
    improving: byTrend[0] && (byTrend[0].delta ?? 0) > 5 ? byTrend[0] : null,
    sliding:
      byTrend.length > 0 && (byTrend[byTrend.length - 1].delta ?? 0) < -5
        ? byTrend[byTrend.length - 1]
        : null,
  };
}

/**
 * Accuracy over the recent half of a subject's attempts minus the earlier
 * half, in percentage points. null when there is not enough history.
 */
function trendFor(series: { correct: number; total: number }[]): number | null {
  if (series.length < MIN_ATTEMPTS_FOR_TREND) return null;

  const mid = Math.floor(series.length / 2);
  const early = series.slice(0, mid);
  const recent = series.slice(mid);

  const rate = (rows: { correct: number; total: number }[]) => {
    const total = rows.reduce((n, r) => n + r.total, 0);
    if (total === 0) return null;
    return (rows.reduce((n, r) => n + r.correct, 0) / total) * 100;
  };

  const a = rate(early);
  const b = rate(recent);
  if (a === null || b === null) return null;

  return Math.round((b - a) * 10) / 10;
}
