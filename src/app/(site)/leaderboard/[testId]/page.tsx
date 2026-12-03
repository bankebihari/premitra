import mongoose from "mongoose";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Test } from "@/models/Test";
import { Container } from "@/components/ui/Container";
import { gateTest } from "@/lib/attempts";
import { formatDuration, getLeaderboard } from "@/lib/ranking";

export const metadata = { title: "Leaderboard" };
export const dynamic = "force-dynamic";

export default async function LeaderboardPage({
  params,
}: PageProps<"/leaderboard/[testId]">) {
  const { testId } = await params;
  const user = await requireUser(`/leaderboard/${testId}`);

  if (!mongoose.Types.ObjectId.isValid(testId)) notFound();
  await dbConnect();

  /*
    The same gate as the test itself. A leaderboard carries other students'
    names and scores, so it must not be readable by someone who cannot open
    the test it belongs to.
  */
  const gate = await gateTest(testId, user.id, user.role);
  if (!gate.ok) notFound();

  const [test, board] = await Promise.all([
    Test.findById(testId).select("title").lean(),
    getLeaderboard(testId, user.id),
  ]);

  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 underline underline-offset-4 hover:text-ink-700"
      >
        <ArrowLeft className="size-3.5" />
        Dashboard
      </Link>

      <header className="mt-5">
        <p className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] text-amber-800">
          <Trophy className="size-3.5" />
          Leaderboard
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          {test?.title ?? "Test"}
        </h1>
        <p className="mt-2 text-ink-500">
          {board.total === 0
            ? "Nobody has finished this test yet."
            : `${board.total} student${board.total === 1 ? " has" : "s have"} finished this test. Each student appears once, at their best score.`}
        </p>
      </header>

      {board.entries.length > 0 && (
        <ol className="mt-8 divide-y divide-ink-200 overflow-hidden rounded-2xl border border-ink-200 bg-white">
          {board.entries.map((row) => (
            <Row key={row.userId} row={row} />
          ))}
        </ol>
      )}

      {/* Shown separately when the viewer is outside the top of the board. */}
      {board.viewer && (
        <>
          <p className="mt-6 text-center text-sm font-semibold text-ink-400">
            Your position
          </p>
          <ol className="mt-2 overflow-hidden rounded-2xl border border-ink-200 bg-white">
            <Row row={board.viewer} />
          </ol>
        </>
      )}
    </Container>
  );
}

function Row({
  row,
}: {
  row: {
    rank: number;
    name: string;
    score: number;
    timeSec: number;
    isViewer: boolean;
  };
}) {
  return (
    <li
      className={`flex items-center gap-4 px-5 py-4 ${
        row.isViewer ? "bg-brand-50" : ""
      }`}
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-xl font-display text-sm font-extrabold tabular-nums ${
          row.rank === 1
            ? "bg-amber-400 text-amber-950"
            : row.rank === 2
              ? "bg-ink-300 text-ink-900"
              : row.rank === 3
                ? "bg-amber-700 text-white"
                : "bg-ink-100 text-ink-600"
        }`}
      >
        {row.rank}
      </span>

      <p className="min-w-0 flex-1 truncate font-semibold text-ink-900">
        {row.name}
        {row.isViewer && (
          <span className="ml-2 rounded-md bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
            You
          </span>
        )}
      </p>

      <p className="shrink-0 text-right">
        <span className="block font-display text-base font-extrabold tabular-nums text-ink-900">
          {row.score}
        </span>
        {row.timeSec > 0 && (
          <span className="block text-xs tabular-nums text-ink-400">
            {formatDuration(row.timeSec)}
          </span>
        )}
      </p>
    </li>
  );
}
