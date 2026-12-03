import mongoose from "mongoose";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Question } from "@/models/Question";
import { TestPlayer } from "@/components/test/TestPlayer";

export const metadata = { title: "Practice" };
export const dynamic = "force-dynamic";

/*
  Deliberately outside the (site) route group, like /test: a practice run gets
  the same bare shell with no navbar to click away into mid-question.
*/
export default async function PracticePage({
  params,
}: PageProps<"/practice/[attemptId]">) {
  const { attemptId } = await params;
  const user = await requireUser(`/practice/${attemptId}`);

  if (!mongoose.Types.ObjectId.isValid(attemptId)) notFound();
  await dbConnect();

  const attempt = await Attempt.findOne({
    _id: attemptId,
    userId: user.id,
    // The daily quiz is the same untimed player with a different question set.
    mode: { $in: ["PRACTICE", "DAILY"] },
  }).lean();

  if (!attempt) notFound();
  if (attempt.status === "SUBMITTED") redirect(`/result/${attemptId}`);

  /*
    The questions are the ones snapshotted when the set was built, in that
    order. As during a test, the answer key never reaches the browser.
  */
  const questions = await Question.find({ _id: { $in: attempt.questionIds } })
    .select("text textHi options optionsHi subject")
    .lean();

  const byId = new Map(questions.map((q) => [String(q._id), q]));
  const ordered = attempt.questionIds
    .map((id) => byId.get(String(id)))
    .filter((q) => q !== undefined);

  if (ordered.length === 0) notFound();

  return (
    <TestPlayer
      attemptId={String(attempt._id)}
      testTitle={
        attempt.mode === "DAILY"
          ? "Daily quiz"
          : attempt.subjectTag
            ? `Practice · ${attempt.subjectTag}`
            : "Practice set"
      }
      expiresAt={attempt.expiresAt.toISOString()}
      untimed
      questions={ordered.map((q) => ({
        id: String(q!._id),
        text: q!.text,
        textHi: q!.textHi ?? "",
        options: q!.options,
        optionsHi: q!.optionsHi ?? [],
        subject: q!.subject ?? "",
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
