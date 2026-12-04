import Link from "next/link";
import mongoose from "mongoose";
import { ArrowLeft, ArrowRight, Dumbbell, Medal, Target, Trophy } from "lucide-react";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Test } from "@/models/Test";
import { Attempt } from "@/models/Attempt";
import { getPerformance } from "@/lib/performance";
import {
  formatDuration,
  getOverallLeaderboard,
  getTestRanking,
  rankWithin,
} from "@/lib/ranking";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "Your rank" };
export const dynamic = "force-dynamic";

/**
 * Where a student stands against everybody else, and what to do about it.
 *
 * The per-test result page already answers "how did I do on that one". This
 * answers "where am I overall", which is the question that brings somebody
 * back tomorrow. It is deliberately not just a board: a rank nobody knows how
 * to move is a number to feel bad about, so every figure on the page is
 * paired with the thing that changes it.
 */
export default async function RankPage() {
  const user = await requireUser("/rank");

  const [board, performance] = await Promise.all([
    getOverallLeaderboard(user.id),
    getPerformance(user.id),
  ]);

  const me = board.entries.find((e) => e.isViewer) ?? board.viewer;

  /*
    The viewer's best attempt at each test, ranked live rather than read off
    the attempt. A rank stamped at submit time goes stale the moment the next
    student sits the same test, and this page is where that would show.
  */
  const bestByTest = new Map<string, { title: string; score: number; attemptId: string }>();
  for (const point of performance.timeline) {
    const held = bestByTest.get(point.testId);
    if (!held || point.score > held.score) {
      bestByTest.set(point.testId, {
        title: point.title,
        score: point.score,
        attemptId: point.attemptId,
      });
    }
  }

  const perTest = await Promise.all(
    [...bestByTest.entries()].map(async ([testId, best]) => {
      const ranking = await getTestRanking(testId);
      return { testId, ...best, ...rankWithin(ranking, best.score) };
    }),
  );
  perTest.sort((a, b) => a.rank - b.rank);

  // What is still on the table, which is the honest answer to "how do I climb".
  await dbConnect();
  const untaken = await Test.find({
    isPublished: true,
    _id: { $nin: [...bestByTest.keys()].map((id) => new mongoose.Types.ObjectId(id)) },
    questionCount: { $gt: 0 },
  })
    .select("title questionCount marksPerQuestion")
    .sort({ order: 1 })
    .lean();

  const marksOnOffer = untaken.reduce(
    (sum, t) => sum + t.questionCount * (t.marksPerQuestion ?? 1),
    0,
  );

  // The nearest person above, because "28 marks behind" moves people in a way
  // that "rank 7" does not.
  const ahead =
    me && me.rank > 1
      ? board.entries.filter((e) => e.rank < me.rank).sort((a, b) => a.score - b.score)[0]
      : null;

  if (!me) {
    const firstTest = await Attempt.findOne({ userId: user.id }).select("_id").lean();
    return (
      <Container className="max-w-xl py-16">
        <div className="rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-soft">
          <Trophy className="mx-auto size-8 text-ink-300" />
          <h1 className="mt-3 font-display text-2xl font-extrabold text-ink-900">
            You are not on the board yet
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
            Finish one full test and you will appear here, with your place
            against everybody else who has sat it.
            {untaken.length > 0 &&
              ` There ${untaken.length === 1 ? "is 1 test" : `are ${untaken.length} tests`} waiting.`}
          </p>
          <ButtonLink href="/dashboard" size="lg" className="mt-7">
            Find a test to take
            <ArrowRight className="size-4" />
          </ButtonLink>
          {firstTest && (
            <p className="mt-4 text-xs text-ink-400">
              Practice sets and daily quizzes do not count towards the board.
            </p>
          )}
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 underline underline-offset-4 hover:text-ink-700"
      >
        <ArrowLeft className="size-4" />
        Dashboard
      </Link>

      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
        Your rank
      </h1>
      <p className="mt-2 max-w-2xl text-ink-500">
        Your best attempt at each test, added together. Equal totals share a
        place, and whoever spent less time is listed first.
      </p>

      {/* Standing */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-ink-900 bg-ink-900 p-6 text-white">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-white/60">
            <Medal className="size-3.5" />
            Overall
          </p>
          <p className="mt-3 font-display text-4xl font-extrabold tabular-nums leading-none">
            #{me.rank}
          </p>
          <p className="mt-2 text-sm text-white/70">
            of {board.total} student{board.total === 1 ? "" : "s"} on the board
          </p>
        </div>

        <Stat label="Total marks" value={String(me.score)} hint={`from ${me.tests} test${me.tests === 1 ? "" : "s"}`} />
        <Stat
          label="Time spent"
          value={me.timeSec > 0 ? formatDuration(me.timeSec) : "—"}
          hint="across those tests"
        />
      </div>

      {/* How to climb */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-extrabold text-ink-900">
          How to climb
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ahead && (
            <Advice
              icon={<Target className="size-4" />}
              title={`${ahead.score - me.score} mark${ahead.score - me.score === 1 ? "" : "s"} to #${ahead.rank}`}
              body={`${ahead.name} is the next person above you, on ${ahead.score} marks from ${ahead.tests} test${ahead.tests === 1 ? "" : "s"}.`}
            />
          )}

          {untaken.length > 0 && (
            <Advice
              icon={<Trophy className="size-4" />}
              title={`${marksOnOffer} marks you have not touched`}
              body={
                untaken.length === 1
                  ? "One published test is still unattempted, and it adds straight to your total."
                  : `${untaken.length} published tests are still unattempted. Every one of them adds straight to your total.`
              }
              href="/dashboard"
              cta="See the tests"
            />
          )}

          {performance.weakest && (
            <Advice
              icon={<Dumbbell className="size-4" />}
              title={`${performance.weakest.subject} is costing you most`}
              body={`You are at ${performance.weakest.accuracy}% there, across ${performance.weakest.total} question${performance.weakest.total === 1 ? "" : "s"}. Practice does not touch the board, but it changes what the next test looks like.`}
              href="/practice"
              cta="Practise it"
            />
          )}

          {untaken.length === 0 && !performance.weakest && (
            <Advice
              icon={<Target className="size-4" />}
              title="Re-sit your weakest test"
              body="Only your best attempt at each test counts, so a second run can only help your total."
              href="/dashboard"
              cta="Pick a test"
            />
          )}
        </div>
      </section>

      {/* Per-test ranks */}
      {perTest.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-extrabold text-ink-900">
            Where you stand on each test
          </h2>
          <ul className="mt-4 space-y-2">
            {perTest.map((row) => (
              <li key={row.testId}>
                <Link
                  href={`/result/${row.attemptId}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-ink-200 bg-white px-5 py-4 shadow-soft transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <span className="w-12 shrink-0 font-display text-lg font-extrabold tabular-nums text-ink-900">
                    #{row.rank}
                  </span>
                  <span className="min-w-40 flex-1 font-semibold text-ink-900">
                    {row.title}
                  </span>
                  <span className="text-sm text-ink-500">
                    {row.score} marks · {row.percentile}% percentile ·{" "}
                    {row.totalCandidates} sat it
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The board */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-extrabold text-ink-900">
          The board
        </h2>
        {/* Scrolls rather than clips: four columns do not fit a phone, and a
            clipped board hides the marks, which is the column people came for. */}
        <div className="mt-4 overflow-x-auto rounded-3xl border border-ink-200 bg-white shadow-soft">
          <table className="w-full min-w-120 text-left">
            <thead>
              <tr className="border-b border-ink-200 text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                <th className="px-5 py-3">#</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3 text-right">Tests</th>
                <th className="px-5 py-3 text-right">Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {board.entries.map((row) => (
                <BoardRow key={row.userId} row={row} />
              ))}
              {board.viewer && (
                <>
                  <tr>
                    <td colSpan={4} className="px-5 py-2 text-center text-ink-300">
                      ⋯
                    </td>
                  </tr>
                  <BoardRow row={board.viewer} />
                </>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-400">
          Daily quizzes and practice sets are not counted — they are for
          learning, not for placing.
        </p>
      </section>
    </Container>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-3xl border border-ink-200 bg-white p-6 shadow-soft">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
        {label}
      </p>
      <p className="mt-3 font-display text-4xl font-extrabold tabular-nums leading-none text-ink-900">
        {value}
      </p>
      <p className="mt-2 text-sm text-ink-500">{hint}</p>
    </div>
  );
}

function Advice({
  icon,
  title,
  body,
  href,
  cta,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-soft">
      <p className="flex items-center gap-2 font-display font-bold text-ink-900">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
          {icon}
        </span>
        {title}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-500">{body}</p>
      {href && cta && (
        <Link
          href={href}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
        >
          {cta}
          <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

function BoardRow({
  row,
}: {
  row: { rank: number; name: string; tests: number; score: number; isViewer: boolean };
}) {
  return (
    <tr className={row.isViewer ? "bg-brand-50" : undefined}>
      <td className="px-5 py-3 font-display font-extrabold tabular-nums text-ink-900">
        {row.rank}
      </td>
      <td className="px-5 py-3 font-semibold text-ink-900">
        {row.name}
        {row.isViewer && (
          <span className="ml-2 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
            You
          </span>
        )}
      </td>
      <td className="px-5 py-3 text-right tabular-nums text-ink-500">{row.tests}</td>
      <td className="px-5 py-3 text-right font-bold tabular-nums text-ink-900">
        {row.score}
      </td>
    </tr>
  );
}
