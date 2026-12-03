import mongoose from "mongoose";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Minus, X } from "lucide-react";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Question } from "@/models/Question";
import { Test } from "@/models/Test";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";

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
          <ButtonLink href={`/test/${String(attempt.testId)}`} size="lg" className="mt-6">
            Back to the test
          </ButtonLink>
        </div>
      </Container>
    );
  }

  const [test, questions] = await Promise.all([
    Test.findById(attempt.testId).lean(),
    // Safe to include the answer key now: the attempt is closed and scored.
    Question.find({ testId: attempt.testId }).sort({ order: 1 }).lean(),
  ]);

  const chosen = new Map(
    attempt.answers.map((a) => [String(a.questionId), a.selectedIndex]),
  );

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
                        <span>{option}</span>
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
              </li>
            );
          })}
        </ol>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <ButtonLink href={`/test/${String(attempt.testId)}`} size="lg">
          Re-attempt this test
        </ButtonLink>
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
