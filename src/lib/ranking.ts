import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { User } from "@/models/User";

/**
 * Rank, percentile and the figures a student compares themselves against.
 *
 * Two decisions shape everything here.
 *
 * **One place per student.** The population is each student's *best* attempt
 * on the test, not every attempt. Otherwise someone who sits the same test
 * four times occupies four places on the leaderboard and pushes everyone else
 * down, and "rank 7 of 40" stops meaning anything.
 *
 * **Ties are broken by time.** Two students on the same score are separated by
 * who finished faster, which is what every real exam does. Without it the
 * leaderboard order would be whatever Mongo returned that day.
 */

export type RankingRow = {
  userId: string;
  score: number;
  timeSec: number;
};

export type TestRanking = {
  rows: RankingRow[];
  total: number;
  topScore: number;
  averageScore: number;
  topTimeSec: number;
};

/**
 * One aggregation over the attempts of a single test, reduced to one row per
 * student. Everything else in this file is arithmetic on the result.
 */
export async function getTestRanking(testId: string | mongoose.Types.ObjectId) {
  await dbConnect();

  const id = typeof testId === "string" ? new mongoose.Types.ObjectId(testId) : testId;

  const rows = await Attempt.aggregate<RankingRow>([
    { $match: { testId: id, status: "SUBMITTED", mode: "TEST" } },
    // Sorting before the group is what makes $first mean "their best attempt".
    { $sort: { score: -1, totalTimeSec: 1 } },
    {
      $group: {
        _id: "$userId",
        score: { $first: "$score" },
        timeSec: { $first: "$totalTimeSec" },
      },
    },
    { $project: { _id: 0, userId: { $toString: "$_id" }, score: 1, timeSec: 1 } },
    { $sort: { score: -1, timeSec: 1 } },
  ]);

  const total = rows.length;
  const sum = rows.reduce((n, r) => n + r.score, 0);

  const ranking: TestRanking = {
    rows,
    total,
    topScore: rows[0]?.score ?? 0,
    topTimeSec: rows[0]?.timeSec ?? 0,
    averageScore: total > 0 ? Math.round((sum / total) * 100) / 100 : 0,
  };

  return ranking;
}

export type RankResult = {
  rank: number;
  percentile: number;
  totalCandidates: number;
};

/**
 * Standard competition ranking: equal scores share a rank and the next rank
 * skips (1, 2, 2, 4). Anything else would tell two students with identical
 * papers that one of them did better.
 */
export function rankWithin(ranking: TestRanking, score: number): RankResult {
  const { rows, total } = ranking;

  const above = rows.filter((r) => r.score > score).length;
  const below = rows.filter((r) => r.score < score).length;

  /*
    Percentile rank, the definition used by the exams students are preparing
    for: the share of the field you beat. The denominator is total - 1 so the
    topper reads 100 and the last place reads 0; with a single candidate there
    is no field to beat, and 100 is the only answer that is not misleading.
  */
  const percentile = total <= 1 ? 100 : Math.round((below / (total - 1)) * 1000) / 10;

  return { rank: above + 1, percentile, totalCandidates: total };
}

/**
 * Writes the rank onto an attempt. Called at submit time, and again from the
 * result page when the field has grown since the figure was stamped — a rank
 * that silently never moves is worse than no rank at all.
 */
export async function stampRank(
  attemptId: string | mongoose.Types.ObjectId,
  testId: string | mongoose.Types.ObjectId,
  score: number,
) {
  const ranking = await getTestRanking(testId);
  const result = rankWithin(ranking, score);

  await Attempt.updateOne(
    { _id: attemptId },
    {
      $set: {
        rank: result.rank,
        percentile: result.percentile,
        totalCandidates: result.totalCandidates,
        rankedAt: new Date(),
      },
    },
  );

  return { ...result, ranking };
}

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string;
  score: number;
  timeSec: number;
  isViewer: boolean;
};

/**
 * The top of the board, plus the viewer's own row even when they are nowhere
 * near it — a student outside the top ten still wants to see their own line.
 */
export async function getLeaderboard(
  testId: string,
  viewerId: string,
  limit = 20,
): Promise<{ entries: LeaderboardEntry[]; viewer: LeaderboardEntry | null; total: number }> {
  const ranking = await getTestRanking(testId);
  const { rows } = ranking;

  const withRank = rows.map((row) => ({
    ...row,
    rank: rankWithin(ranking, row.score).rank,
  }));

  const top = withRank.slice(0, limit);
  const viewerRow = withRank.find((r) => r.userId === viewerId) ?? null;

  // One lookup for every name shown, rather than one query per row.
  const needed = new Set(top.map((r) => r.userId));
  if (viewerRow) needed.add(viewerRow.userId);

  const users = await User.find({
    _id: { $in: [...needed].map((v) => new mongoose.Types.ObjectId(v)) },
  })
    .select("name")
    .lean();

  const nameById = new Map(users.map((u) => [String(u._id), u.name]));

  const toEntry = (r: (typeof withRank)[number]): LeaderboardEntry => ({
    rank: r.rank,
    userId: r.userId,
    name: nameById.get(r.userId) ?? "A student",
    score: r.score,
    timeSec: r.timeSec,
    isViewer: r.userId === viewerId,
  });

  return {
    entries: top.map(toEntry),
    // Left out when they are already in the list above, to avoid a duplicate row.
    viewer:
      viewerRow && !top.some((r) => r.userId === viewerId) ? toEntry(viewerRow) : null,
    total: ranking.total,
  };
}

export type OverallRow = {
  rank: number;
  userId: string;
  name: string;
  /** Marks from their best attempt at each test, added together. */
  score: number;
  /** How many different tests those marks came from. */
  tests: number;
  timeSec: number;
  isViewer: boolean;
};

/**
 * The board across every test, rather than within one.
 *
 * Ranked on marks added up over each student's best attempt at each test, so
 * the way to climb is to sit more tests and to sit them better — the two
 * things the site exists to get people doing. An average would say the
 * opposite: it would reward taking one test well and never risking a second.
 *
 * Only tests count. Daily quizzes and practice sets carry no test id and are
 * deliberately left out: they are for learning, not for competing, and
 * counting them would turn the board into a measure of who clicks most.
 */
export async function getOverallLeaderboard(
  viewerId: string,
  limit = 20,
): Promise<{ entries: OverallRow[]; viewer: OverallRow | null; total: number }> {
  await dbConnect();

  const rows = await Attempt.aggregate<{
    userId: string;
    score: number;
    tests: number;
    timeSec: number;
  }>([
    { $match: { status: "SUBMITTED", mode: "TEST", testId: { $ne: null } } },
    // Sorted before the first grouping so $first is the best attempt, the
    // same rule the per-test board uses.
    { $sort: { score: -1, totalTimeSec: 1 } },
    {
      $group: {
        _id: { user: "$userId", test: "$testId" },
        score: { $first: "$score" },
        timeSec: { $first: "$totalTimeSec" },
      },
    },
    {
      $group: {
        _id: "$_id.user",
        score: { $sum: "$score" },
        tests: { $sum: 1 },
        timeSec: { $sum: "$timeSec" },
      },
    },
    { $project: { _id: 0, userId: { $toString: "$_id" }, score: 1, tests: 1, timeSec: 1 } },
    { $sort: { score: -1, timeSec: 1 } },
  ]);

  // Standard competition ranking, as on the per-test board: equal totals share
  // a place and the next one skips.
  const ranked = rows.map((row) => ({
    ...row,
    rank: rows.filter((o) => o.score > row.score).length + 1,
  }));

  const top = ranked.slice(0, limit);
  const viewerRow = ranked.find((r) => r.userId === viewerId) ?? null;

  const needed = new Set(top.map((r) => r.userId));
  if (viewerRow) needed.add(viewerRow.userId);

  const users = await User.find({
    _id: { $in: [...needed].map((v) => new mongoose.Types.ObjectId(v)) },
  })
    .select("name")
    .lean();

  const nameById = new Map(users.map((u) => [String(u._id), u.name]));

  const toRow = (r: (typeof ranked)[number]): OverallRow => ({
    rank: r.rank,
    userId: r.userId,
    name: nameById.get(r.userId) ?? "A student",
    score: r.score,
    tests: r.tests,
    timeSec: r.timeSec,
    isViewer: r.userId === viewerId,
  });

  return {
    entries: top.map(toRow),
    viewer:
      viewerRow && !top.some((r) => r.userId === viewerId) ? toRow(viewerRow) : null,
    total: ranked.length,
  };
}

/** mm:ss for a duration, or h:mm:ss once it passes an hour. */
export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}
