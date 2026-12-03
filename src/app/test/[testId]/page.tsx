import Link from "next/link";
import { AlertTriangle, ArrowLeft, Lock } from "lucide-react";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Question } from "@/models/Question";
import { gateTest, startOrResumeAttempt } from "@/lib/attempts";
import { TestPlayer } from "@/components/test/TestPlayer";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "Test" };
export const dynamic = "force-dynamic";

/** Why the test could not be opened, in words a student can act on. */
const GATE_COPY: Record<string, { title: string; body: string; cta: string; href: string }> = {
  NOT_FOUND: {
    title: "That test is not available",
    body: "It may have been unpublished, or the link is wrong.",
    cta: "Back to the series",
    href: "/series",
  },
  LOCKED: {
    title: "This test is for subscribers",
    body: "Your account does not currently have an active subscription covering this series.",
    cta: "See plans",
    href: "/pricing",
  },
  EMPTY: {
    title: "This test has no questions yet",
    body: "Nothing has been added to it. Please try another test in the series.",
    cta: "Back to the series",
    href: "/series",
  },
  UNANSWERED: {
    title: "This test is still being prepared",
    body: "Some questions do not have their correct answer marked yet, so the test cannot be scored fairly. It will open once that is finished.",
    cta: "Back to the series",
    href: "/series",
  },
};

function GateNotice({ reason }: { reason: string }) {
  const copy = GATE_COPY[reason] ?? GATE_COPY.NOT_FOUND;
  return (
    <div className="grid min-h-dvh place-items-center bg-ink-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-8 text-center shadow-soft">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-ink-100 text-ink-500">
          {reason === "LOCKED" ? (
            <Lock className="size-6" />
          ) : (
            <AlertTriangle className="size-6" />
          )}
        </span>
        <h1 className="mt-5 font-display text-xl font-extrabold text-ink-900">
          {copy.title}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{copy.body}</p>
        <ButtonLink href={copy.href} size="lg" className="mt-6">
          {copy.cta}
        </ButtonLink>
        <Link
          href="/dashboard"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 underline underline-offset-4 hover:text-ink-700"
        >
          <ArrowLeft className="size-3.5" />
          Go to your dashboard
        </Link>
      </div>
    </div>
  );
}

export default async function TestPage({ params }: PageProps<"/test/[testId]">) {
  const { testId } = await params;
  const user = await requireUser(`/test/${testId}`);

  const gate = await gateTest(testId, user.id, user.role);
  if (!gate.ok) return <GateNotice reason={gate.reason} />;

  const { attempt, expired } = await startOrResumeAttempt(user.id, gate.test);
  if (expired || !attempt) {
    return (
      <div className="grid min-h-dvh place-items-center bg-ink-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-8 text-center shadow-soft">
          <h1 className="font-display text-xl font-extrabold text-ink-900">
            Your previous attempt ran out of time
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
            It has been submitted and scored with the answers you had saved.
          </p>
          <ButtonLink href="/dashboard" size="lg" className="mt-6">
            See your results
          </ButtonLink>
        </div>
      </div>
    );
  }

  await dbConnect();

  /*
    correctIndex and explanation are never selected here. The answer key must
    not reach the browser while the test is in progress — the page source and
    the network tab are both readable by the student.
  */
  const questions = await Question.find({ testId: gate.test._id })
    .sort({ order: 1 })
    .select("text textHi options optionsHi subject")
    .lean();

  return (
    <TestPlayer
      attemptId={String(attempt._id)}
      testTitle={gate.test.title}
      expiresAt={attempt.expiresAt.toISOString()}
      questions={questions.map((q) => ({
        id: String(q._id),
        text: q.text,
        textHi: q.textHi ?? "",
        options: q.options,
        optionsHi: q.optionsHi ?? [],
        subject: q.subject ?? "",
      }))}
      initialAnswers={attempt.answers.map((a) => ({
        questionId: String(a.questionId),
        selectedIndex: a.selectedIndex ?? null,
        markedForReview: a.markedForReview,
        timeSpentSec: a.timeSpentSec ?? 0,
      }))}
    />
  );
}
