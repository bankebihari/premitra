import Link from "next/link";
import { ArrowLeft, BookmarkCheck } from "lucide-react";
import { requireUser } from "@/lib/session";
import { dbConnect } from "@/lib/mongodb";
import { Bookmark } from "@/models/Bookmark";
import { QuestionNote } from "@/models/QuestionNote";
import { Question } from "@/models/Question";
import { Test } from "@/models/Test";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { QuestionTools } from "@/components/study/QuestionTools";

export const metadata = { title: "Saved questions" };
export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const user = await requireUser("/saved");
  await dbConnect();

  const bookmarks = await Bookmark.find({ userId: user.id })
    .sort({ createdAt: -1 })
    .lean();

  if (bookmarks.length === 0) {
    return (
      <Container className="max-w-xl py-16">
        <div className="rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-soft">
          <h1 className="font-display text-2xl font-extrabold text-ink-900">
            Nothing saved yet
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
            On any result page, tap <strong>Save for revision</strong> under a
            question and it will wait for you here — with the correct answer,
            the explanation and your own note.
          </p>
          <ButtonLink href="/dashboard" size="lg" className="mt-7">
            Back to your tests
          </ButtonLink>
        </div>
      </Container>
    );
  }

  /*
    The bookmark row is the index; the question is read fresh so a corrected
    answer or a rewritten explanation shows up here too. A question deleted
    since it was saved simply drops out of the list.
  */
  const questionIds = bookmarks.map((b) => b.questionId);
  const [questions, notes, tests] = await Promise.all([
    Question.find({ _id: { $in: questionIds } }).lean(),
    QuestionNote.find({ userId: user.id, questionId: { $in: questionIds } })
      .select("questionId body")
      .lean(),
    Test.find({ _id: { $in: bookmarks.map((b) => b.testId) } })
      .select("title")
      .lean(),
  ]);

  const questionById = new Map(questions.map((q) => [String(q._id), q]));
  const noteByQuestion = new Map(notes.map((n) => [String(n.questionId), n.body]));
  const titleByTest = new Map(tests.map((t) => [String(t._id), t.title]));

  const rows = bookmarks
    .map((b) => ({
      bookmark: b,
      question: questionById.get(String(b.questionId)),
      testTitle: titleByTest.get(String(b.testId)) ?? "Test",
    }))
    .filter((r) => r.question !== undefined);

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
          <BookmarkCheck className="size-3.5" />
          Saved
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Questions you kept
        </h1>
        <p className="mt-2 text-ink-500">
          {rows.length} question{rows.length === 1 ? "" : "s"}, newest first.
          Unsaving one here removes it from the list on your next visit.
        </p>
      </header>

      <ol className="mt-8 space-y-4">
        {rows.map(({ bookmark, question, testTitle }) => {
          const q = question!;
          return (
            <li
              key={String(bookmark._id)}
              className="rounded-2xl border border-ink-200 bg-white p-6"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-400">
                {testTitle}
                {q.subject ? ` · ${q.subject}` : ""}
              </p>

              <p className="mt-2 text-[15px] font-semibold leading-relaxed text-ink-900">
                {q.text}
              </p>
              {q.textHi && (
                <p className="mt-1 text-[15px] leading-relaxed text-ink-600">
                  {q.textHi}
                </p>
              )}

              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {q.options.map((option, oi) => (
                  <li
                    key={oi}
                    className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
                      oi === q.correctIndex
                        ? "bg-emerald-50 font-semibold text-emerald-800"
                        : "text-ink-600"
                    }`}
                  >
                    <span className="shrink-0 font-bold">
                      {String.fromCharCode(65 + oi)}.
                    </span>
                    <span>{option}</span>
                    {oi === q.correctIndex && (
                      <span className="ml-auto shrink-0 text-xs">correct</span>
                    )}
                  </li>
                ))}
              </ul>

              {q.explanation && (
                <p className="mt-4 rounded-lg bg-ink-50 px-4 py-3 text-sm leading-relaxed text-ink-700">
                  <span className="font-semibold">Why: </span>
                  {q.explanation}
                </p>
              )}

              <QuestionTools
                questionId={String(q._id)}
                initialSaved
                initialNote={noteByQuestion.get(String(q._id)) ?? ""}
              />
            </li>
          );
        })}
      </ol>
    </Container>
  );
}
