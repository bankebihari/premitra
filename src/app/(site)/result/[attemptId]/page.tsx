import mongoose from "mongoose";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  Minus,
  PlayCircle,
  Trophy,
  X,
} from "lucide-react";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Question } from "@/models/Question";
import { Test } from "@/models/Test";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import {
  formatDuration,
  getTestRanking,
  rankWithin,
  stampRank,
} from "@/lib/ranking";
import { Bookmark } from "@/models/Bookmark";
import { QuestionNote } from "@/models/QuestionNote";
import { QuestionTools } from "@/components/study/QuestionTools";
import { Discussion } from "@/components/study/Discussion";
import { PrintButton } from "@/components/study/PrintButton";

export const metadata = { title: "Result" };
export const dynamic = "force-dynamic";

export default async function ResultPage({ params }: PageProps<"/result/[attemptId]">) {
  const { attemptId } = await params;
  const user = await requireUser(`/result/${attemptId}`);

  if (!mongoose.Types.ObjectId.isValid(attemptId)) notFound();
  await dbConnect();

  // Scoped to the signed-in user: one student must never read another's result.
  const attempt = await Attempt.findOne({ _id: attemptId, userId: user.id }).lean();
  if (!attempt) notFound();

  if (attempt.status !== "SUBMITTED") {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-ink-200 bg-white p-8 text-center shadow-soft">
          <h1 className="font-display text-xl font-extrabold text-ink-900">
            This test is still in progress
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
            Finish and submit it to see your score.
          </p>
          <ButtonLink
            href={
              attempt.testId
                ? `/test/${String(attempt.testId)}`
                : `/practice/${attemptId}`
            }
            size="lg"
            className="mt-6"
          >
            Back to the test
          </ButtonLink>
        </div>
      </Container>
    );
  }

  /*
    A practice run or the daily quiz has no test behind it, so the questions
    come from the list snapshotted onto the attempt when it started. Resolving
    them by testId instead would find nothing and leave the answer key empty
    on exactly the attempts a student is most likely to review.
  */
  const fromOwnList = attempt.questionIds.length > 0;

  const [test, found] = await Promise.all([
    attempt.testId ? Test.findById(attempt.testId).lean() : null,
    // Safe to include the answer key now: the attempt is closed and scored.
    fromOwnList
      ? Question.find({ _id: { $in: attempt.questionIds } }).lean()
      : Question.find({ testId: attempt.testId }).sort({ order: 1 }).lean(),
  ]);

  /*
    $in gives no order, so a snapshotted set is put back into the order it was
    asked in — the same order the palette used during the attempt.
  */
  const questions = fromOwnList
    ? attempt.questionIds
        .map((id) => found.find((q) => String(q._id) === String(id)))
        .filter((q): q is (typeof found)[number] => Boolean(q))
    : found;

  const chosen = new Map(
    attempt.answers.map((a) => [String(a.questionId), a.selectedIndex]),
  );
  const secondsOn = new Map(
    attempt.answers.map((a) => [String(a.questionId), a.timeSpentSec ?? 0]),
  );

  // Two queries for the whole page rather than one pair per question card.
  // Keyed on the questions actually on this page, not on the test: a practice
  // attempt has no test, and its bookmarks would otherwise never show.
  const shownIds = questions.map((q) => q._id);
  const [bookmarks, notes] = await Promise.all([
    Bookmark.find({ userId: user.id, questionId: { $in: shownIds } })
      .select("questionId")
      .lean(),
    QuestionNote.find({ userId: user.id, questionId: { $in: shownIds } })
      .select("questionId body")
      .lean(),
  ]);
  const savedIds = new Set(bookmarks.map((b) => String(b.questionId)));
  const noteByQuestion = new Map(notes.map((n) => [String(n.questionId), n.body]));

  /*
    Rank is read from the attempt, not recomputed on every view. It is only
    worked out again when the field has grown since it was stamped — otherwise
    a student who opens an old result after fifty more people sat the test
    would still be shown their rank out of three.

    Practice runs and the daily quiz are never ranked, so they skip all of it.
  */
  const rankedTestId = attempt.mode === "TEST" ? attempt.testId : null;
  const ranked = rankedTestId !== null;
  const ranking = rankedTestId ? await getTestRanking(rankedTestId) : null;

  let rank = attempt.rank;
  let percentile = attempt.percentile;
  let totalCandidates = attempt.totalCandidates;

  if (ranking && (rank === null || totalCandidates !== ranking.total)) {
    const fresh = rankWithin(ranking, attempt.score);
    rank = fresh.rank;
    percentile = fresh.percentile;
    totalCandidates = fresh.totalCandidates;
    // Fire and forget: the page already has the right numbers to show.
    if (rankedTestId) void stampRank(attempt._id, rankedTestId, attempt.score);
  }

  const headline = [
    { label: "Score", value: `${attempt.score} / ${attempt.totalMarks}` },
    { label: "Percentage", value: `${attempt.percentage}%` },
    { label: "Correct", value: attempt.correctCount },
    { label: "Wrong", value: attempt.wrongCount },
    { label: "Skipped", value: attempt.unattemptedCount },
  ];

  return (
    <Container className="py-12 sm:py-16">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 underline underline-offset-4 hover:text-ink-700"
      >
        <ArrowLeft className="size-3.5" />
        Dashboard
      </Link>

      <header className="mt-5">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          {test?.title ?? "Result"}
        </h1>
        <p className="mt-2 text-ink-500">
          Submitted{" "}
          {attempt.submittedAt?.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
          {attempt.autoSubmitted && " · time ran out"}
        </p>
      </header>

      {ranking && rank !== null && totalCandidates > 1 && (
        <section className="mt-8 overflow-hidden rounded-3xl border border-ink-900 bg-ink-900 text-white">
          <div className="grid gap-px bg-white/10 sm:grid-cols-3">
            <div className="bg-ink-900 px-6 py-7 text-center">
              <p className="font-display text-4xl font-extrabold tabular-nums">
                {rank}
                <span className="text-xl font-bold text-white/50">
                  {" "}
                  / {totalCandidates}
                </span>
              </p>
              <p className="mt-1 text-sm text-white/70">Rank</p>
            </div>
            <div className="bg-ink-900 px-6 py-7 text-center">
              <p className="font-display text-4xl font-extrabold tabular-nums">
                {percentile}
                <span className="text-xl font-bold text-white/50">%</span>
              </p>
              <p className="mt-1 text-sm text-white/70">Percentile</p>
            </div>
            <div className="bg-ink-900 px-6 py-7 text-center">
              <p className="font-display text-4xl font-extrabold tabular-nums">
                {attempt.totalTimeSec > 0 ? formatDuration(attempt.totalTimeSec) : "—"}
              </p>
              <p className="mt-1 text-sm text-white/70">Your time</p>
            </div>
          </div>

          {/* How you sit against the field, which is the whole point of a rank. */}
          <div className="grid gap-x-8 gap-y-3 border-t border-white/10 px-6 py-5 text-sm sm:grid-cols-3">
            <p className="flex items-center justify-between gap-3 text-white/80">
              <span>Topper</span>
              <strong className="font-bold text-white tabular-nums">
                {ranking.topScore} / {attempt.totalMarks}
              </strong>
            </p>
            <p className="flex items-center justify-between gap-3 text-white/80">
              <span>Average</span>
              <strong className="font-bold text-white tabular-nums">
                {ranking.averageScore} / {attempt.totalMarks}
              </strong>
            </p>
            <p className="flex items-center justify-between gap-3 text-white/80">
              <span>Topper&rsquo;s time</span>
              <strong className="font-bold text-white tabular-nums">
                {ranking.topTimeSec > 0 ? formatDuration(ranking.topTimeSec) : "—"}
              </strong>
            </p>
          </div>

          <div className="border-t border-white/10 px-6 py-4">
            <Link
              href={`/leaderboard/${String(attempt.testId)}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-white underline underline-offset-4 hover:text-white/80"
            >
              <Trophy className="size-4" />
              See the full leaderboard
            </Link>
          </div>
        </section>
      )}

      {ranked && totalCandidates <= 1 && (
        <p className="mt-8 rounded-2xl border border-ink-200 bg-ink-50 p-5 text-sm leading-relaxed text-ink-600">
          You are the first to sit this test, so there is no field to rank
          against yet. Your rank and percentile will appear here once other
          students attempt it.
        </p>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 sm:grid-cols-5">
        {headline.map((item) => (
          <div key={item.label} className="bg-white px-5 py-6 text-center">
            <dd className="font-display text-2xl font-extrabold tabular-nums text-ink-900">
              {item.value}
            </dd>
            <dt className="mt-1 text-sm text-ink-500">{item.label}</dt>
          </div>
        ))}
      </dl>

      {attempt.subjectStats.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-bold text-ink-900">
            Subject-wise breakdown
          </h2>
          <ul className="mt-4 divide-y divide-ink-200 overflow-hidden rounded-2xl border border-ink-200 bg-white">
            {attempt.subjectStats.map((row) => (
              <li
                key={row.subject}
                className="flex flex-wrap items-center gap-4 px-6 py-4"
              >
                <p className="min-w-0 flex-1 font-semibold text-ink-900">
                  {row.subject || "Untagged"}
                </p>
                <p className="text-sm tabular-nums text-ink-600">
                  <span className="font-semibold text-emerald-700">{row.correct}</span>{" "}
                  correct ·{" "}
                  <span className="font-semibold text-rose-700">{row.wrong}</span> wrong ·{" "}
                  <span className="font-semibold text-ink-500">{row.skipped}</span>{" "}
                  skipped
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold text-ink-900">
          Every question, with the correct answer
        </h2>

        <ol className="mt-4 space-y-4">
          {questions.map((q, index) => {
            const picked = chosen.get(String(q._id));
            const answered = picked !== null && picked !== undefined;
            const right = answered && picked === q.correctIndex;

            return (
              <li
                key={String(q._id)}
                className="rounded-2xl border border-ink-200 bg-white p-6"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                      !answered
                        ? "bg-ink-100 text-ink-500"
                        : right
                          ? "bg-emerald-600 text-white"
                          : "bg-rose-500 text-white"
                    }`}
                  >
                    {!answered ? (
                      <Minus className="size-3.5" />
                    ) : right ? (
                      <Check className="size-3.5" />
                    ) : (
                      <X className="size-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-relaxed text-ink-900">
                      {index + 1}. {q.text}
                    </p>
                    {q.textHi && (
                      <p className="mt-1 text-[15px] leading-relaxed text-ink-600">
                        {q.textHi}
                      </p>
                    )}
                  </div>
                  {(secondsOn.get(String(q._id)) ?? 0) > 0 && (
                    <span
                      className="shrink-0 rounded-lg bg-ink-100 px-2 py-1 text-xs font-semibold tabular-nums text-ink-600"
                      title="Time you spent on this question"
                    >
                      <Clock className="mr-1 inline size-3 align-[-2px]" />
                      {formatDuration(secondsOn.get(String(q._id)) ?? 0)}
                    </span>
                  )}
                </div>

                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {q.options.map((option, oi) => {
                    const isCorrect = oi === q.correctIndex;
                    const isPicked = oi === picked;
                    return (
                      <li
                        key={oi}
                        className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
                          isCorrect
                            ? "bg-emerald-50 font-semibold text-emerald-800"
                            : isPicked
                              ? "bg-rose-50 font-semibold text-rose-800"
                              : "text-ink-600"
                        }`}
                      >
                        <span className="shrink-0 font-bold">
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <span>
                          {option}
                          {q.optionsHi?.[oi] && (
                            <span className="mt-0.5 block font-normal text-ink-500">
                              {q.optionsHi[oi]}
                            </span>
                          )}
                        </span>
                        {isPicked && !isCorrect && (
                          <span className="ml-auto shrink-0 text-xs">your answer</span>
                        )}
                        {isCorrect && (
                          <span className="ml-auto shrink-0 text-xs">correct</span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {q.explanation && (
                  <p className="mt-4 rounded-lg bg-ink-50 px-4 py-3 text-sm leading-relaxed text-ink-700">
                    <span className="font-semibold">Why: </span>
                    {q.explanation}
                  </p>
                )}

                {q.videoUrl && (
                  <a
                    href={q.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                  >
                    <PlayCircle className="size-3.5" />
                    Watch the video solution
                  </a>
                )}

                <div className="print:hidden">
                  <Discussion questionId={String(q._id)} />
                </div>

                <div className="print:hidden">
                  <QuestionTools
                    questionId={String(q._id)}
                    initialSaved={savedIds.has(String(q._id))}
                    initialNote={noteByQuestion.get(String(q._id)) ?? ""}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="print:hidden mt-10 flex flex-wrap gap-3">
        <PrintButton />
        {attempt.testId ? (
          <ButtonLink href={`/test/${String(attempt.testId)}`} size="lg">
            Re-attempt this test
          </ButtonLink>
        ) : (
          <ButtonLink href="/practice" size="lg">
            Practise another set
          </ButtonLink>
        )}
        <ButtonLink
          href="/dashboard"
          variant="white"
          size="lg"
          className="border border-ink-200"
        >
          Back to dashboard
        </ButtonLink>
      </div>
    </Container>
  );
}
