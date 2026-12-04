import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { DailyQuiz } from "@/models/DailyQuiz";
import { Streak } from "@/models/Streak";
import { Question } from "@/models/Question";
import { Series } from "@/models/Series";
import { Attempt } from "@/models/Attempt";

/** How many questions a daily quiz holds. Short enough to do before class. */
export const DAILY_SIZE = 5;

/**
 * "Today" in India, as YYYY-MM-DD.
 *
 * The server may be anywhere — Netlify runs in UTC — but the students are all
 * in one timezone, and the day has to turn over at midnight for them, not at
 * 5:30am. Everything about streaks is compared on this string.
 */
export function indiaDay(at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** The day before a given YYYY-MM-DD, as a YYYY-MM-DD. */
function previousDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** How many whole days lie between two YYYY-MM-DD strings. */
function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.POSITIVE_INFINITY;
  return Math.round((b - a) / 86_400_000);
}

/**
 * Today's quiz, created on first request of the day.
 *
 * Built lazily rather than by a scheduled job: there is no scheduler in this
 * deployment, and a quiz nobody has asked for does not need to exist. The
 * unique index on `day` is what makes two students arriving at the same
 * moment share one quiz instead of racing to create two.
 */
export async function getTodaysQuiz() {
  await dbConnect();
  const day = indiaDay();

  const existing = await DailyQuiz.findOne({ day }).lean();
  if (existing && existing.questionIds.length > 0) return existing;

  const published = await Series.find({ isPublished: true }).select("_id").lean();

  const picked = await Question.aggregate<{ _id: mongoose.Types.ObjectId }>([
    {
      $match: {
        seriesId: { $in: published.map((s) => s._id) },
        correctIndex: { $ne: null },
      },
    },
    { $sample: { size: DAILY_SIZE } },
    { $project: { _id: 1 } },
  ]);

  if (picked.length === 0) return null;

  try {
    const created = await DailyQuiz.create({
      day,
      questionIds: picked.map((p) => p._id),
    });
    return created.toObject();
  } catch (error) {
    // Someone else created today's quiz first; theirs is the one everyone gets.
    if ((error as { code?: number })?.code === 11000) {
      return DailyQuiz.findOne({ day }).lean();
    }
    throw error;
  }
}

/**
 * Whether there is a quiz to be had today, without building one.
 *
 * The dashboard asks this on every view, so it stays a lookup and an
 * existence check: getTodaysQuiz() writes, and a page render is no place for
 * that. The answer is the same condition getTodaysQuiz() uses to pick its
 * questions, so the button cannot promise a quiz the opener would refuse.
 */
export async function isDailyQuizReady(): Promise<boolean> {
  await dbConnect();

  const existing = await DailyQuiz.findOne({ day: indiaDay() })
    .select("questionIds")
    .lean();
  if (existing) return existing.questionIds.length > 0;

  const published = await Series.find({ isPublished: true }).select("_id").lean();
  if (published.length === 0) return false;

  // An unanswered question cannot be marked, so it is no use in a quiz.
  const usable = await Question.exists({
    seriesId: { $in: published.map((s) => s._id) },
    correctIndex: { $ne: null },
  });

  return Boolean(usable);
}

export type StreakState = {
  current: number;
  longest: number;
  doneToday: boolean;
  /** The attempt for today's quiz, when there is one. */
  todayAttemptId: string | null;
};

export async function getStreak(userId: string): Promise<StreakState> {
  await dbConnect();
  const day = indiaDay();

  const [streak, todays] = await Promise.all([
    Streak.findOne({ userId }).lean(),
    Attempt.findOne({
      userId,
      mode: "DAILY",
      startedAt: { $gte: new Date(`${day}T00:00:00+05:30`) },
    })
      .select("_id status")
      .lean(),
  ]);

  /*
    A streak is only "current" while it is still alive. If the last counted day
    is older than yesterday the run is over, so it is reported as zero rather
    than showing a stale number from last month.
  */
  const last = streak?.lastDay ?? "";
  const alive =
    last === day || last === previousDay(day) || (!streak?.graceUsed && daysBetween(last, day) === 2);

  return {
    current: streak && alive ? streak.current : 0,
    longest: streak?.longest ?? 0,
    doneToday: todays?.status === "SUBMITTED",
    todayAttemptId: todays ? String(todays._id) : null,
  };
}

/**
 * Counts today towards the student's streak. Called once, when a daily quiz is
 * submitted. Doing the quiz twice in a day does not advance it twice.
 */
export async function recordStreakDay(userId: string) {
  await dbConnect();
  const day = indiaDay();

  const streak = await Streak.findOne({ userId });

  if (!streak) {
    await Streak.create({ userId, current: 1, longest: 1, lastDay: day, graceUsed: false });
    return { current: 1, longest: 1 };
  }

  if (streak.lastDay === day) {
    return { current: streak.current, longest: streak.longest };
  }

  const gap = daysBetween(streak.lastDay, day);

  let current: number;
  let graceUsed = streak.graceUsed;

  if (gap === 1) {
    current = streak.current + 1;
  } else if (gap === 2 && !streak.graceUsed) {
    // One missed day forgiven per run, so a single busy day does not undo
    // three weeks of work.
    current = streak.current + 1;
    graceUsed = true;
  } else {
    current = 1;
    graceUsed = false;
  }

  const longest = Math.max(streak.longest, current);

  await Streak.updateOne(
    { _id: streak._id },
    { $set: { current, longest, lastDay: day, graceUsed } },
  );

  return { current, longest };
}
