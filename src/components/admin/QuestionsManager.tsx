"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Banner, Select, TextArea, TextInput } from "./FormControls";
import { ImportDialog } from "./ImportDialog";

type TestRow = {
  id: string;
  title: string;
  stage: string;
  seriesId: string;
  seriesTitle: string;
  questionCount: number;
  isFree: boolean;
};

type QuestionRow = {
  id: string;
  text: string;
  options: string[];
  /** null when imported from a paper with no answer key. */
  correctIndex: number | null;
  explanation: string;
  videoUrl: string;
  subject: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
};

type Draft = {
  id?: string;
  text: string;
  options: string[];
  /*
    null while nobody has chosen. A new question starts null rather than 0 so
    that opening an imported question and saving it cannot silently stamp
    option A as the correct answer.
  */
  correctIndex: number | null;
  explanation: string;
  videoUrl: string;
  subject: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
};

const blankDraft: Draft = {
  text: "",
  options: ["", "", "", ""],
  correctIndex: null,
  explanation: "",
  videoUrl: "",
  subject: "",
  difficulty: "MEDIUM",
};

/** Subjects come from the database, so the screen is told about them. */
export type SubjectOption = { id: string; name: string };

type SeriesOption = { id: string; title: string; slug: string; isPublished: boolean };

export function QuestionsManager({
  subjects,
  initialTestId = "",
}: {
  subjects: SubjectOption[];
  /** The test named in the URL, so a link from the series page lands on it. */
  initialTestId?: string;
}) {
  const subjectOptions = [
    { value: "", label: "— No subject —" },
    ...subjects.map((s) => ({ value: s.id, label: s.name })),
  ];

  const [tests, setTests] = useState<TestRow[]>([]);
  const [seriesList, setSeriesList] = useState<SeriesOption[]>([]);
  const [testId, setTestId] = useState(initialTestId);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [loadingTests, setLoadingTests] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [importing, setImporting] = useState(false);
  const [marking, setMarking] = useState<string | null>(null);

  const loadTests = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/tests");
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not load tests.");
      setTests(body.tests);
      setSeriesList(body.series ?? []);
      setTestId((current) => {
        // An id from the URL wins, but only if that test still exists.
        if (current && body.tests.some((t: TestRow) => t.id === current)) return current;
        return body.tests[0]?.id ?? "";
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load tests.");
    } finally {
      setLoadingTests(false);
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    if (!testId) return;
    setLoadingQuestions(true);
    try {
      const res = await fetch(`/api/admin/questions?testId=${testId}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not load questions.");
      setQuestions(body.questions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load questions.");
    } finally {
      setLoadingQuestions(false);
    }
  }, [testId]);

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const selectedTest = tests.find((t) => t.id === testId);

  /*
    Marking from the list matters because a PDF import can land dozens of
    questions at once; opening the full editor for each one would make the
    job unreasonable.
  */
  async function markAnswer(q: QuestionRow, index: number) {
    setMarking(q.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/questions/${q.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correctIndex: index }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Could not save that answer.");
        return;
      }
      // Update in place so the list does not jump while working down it.
      setQuestions((prev) =>
        prev.map((row) => (row.id === q.id ? { ...row, correctIndex: index } : row)),
      );
    } finally {
      setMarking(null);
    }
  }

  async function remove(q: QuestionRow) {
    if (!window.confirm("Delete this question?")) return;
    const res = await fetch(`/api/admin/questions/${q.id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Could not delete.");
      return;
    }
    await Promise.all([loadQuestions(), loadTests()]);
  }

  /*
    Grouped by series rather than by stage: a flat list of every test on the
    site is no help in finding the one you just clicked. Grouping is keyed by
    id, not title, because two series may share a name — this project has two
    called "BPSC" — and merging them would hide half the tests in plain sight.
  */
  const grouped = seriesList
    .map((series) => {
      const sameName = seriesList.filter((o) => o.title === series.title).length > 1;
      return {
        key: series.id,
        // Only spell out the slug when the bare title would be ambiguous.
        label:
          series.title +
          (sameName ? ` · /${series.slug}` : "") +
          (series.isPublished ? "" : " — draft"),
        rows: tests.filter((t) => t.seriesId === series.id),
      };
    })
    .filter((group) => group.rows.length > 0);

  const orphans = tests.filter((t) => !seriesList.some((o) => o.id === t.seriesId));
  if (orphans.length > 0) {
    grouped.push({ key: "none", label: "Not in a series", rows: orphans });
  }

  /** Keeps the chosen test in the URL so Back, reload and sharing all work. */
  function chooseTest(id: string) {
    setTestId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("test", id);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/admin/series"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="size-4" />
            Series & tests
          </Link>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">
            {selectedTest ? selectedTest.title : "Questions"}
          </h1>
          <p className="mt-2 text-ink-500">
            {selectedTest
              ? `In ${selectedTest.seriesTitle}. Add questions one at a time, or import a file.`
              : "Add questions one at a time, or bulk import hundreds from a spreadsheet."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="white"
            size="lg"
            className="border border-ink-200"
            onClick={() => setImporting(true)}
            disabled={!testId}
          >
            <FileUp className="size-4" />
            Bulk import
          </Button>
          <Button size="lg" onClick={() => setDraft({ ...blankDraft })} disabled={!testId}>
            <Plus className="size-4" />
            Add question
          </Button>
        </div>
      </header>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}

      {/* Test picker */}
      <div className="mt-8 rounded-2xl border border-ink-200 bg-white p-5 shadow-soft">
        <label htmlFor="testPicker" className="block text-sm font-semibold text-ink-800">
          Test
        </label>
        {loadingTests ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-500">
            <Loader2 className="size-4 animate-spin" /> Loading tests…
          </p>
        ) : (
          <select
            id="testPicker"
            value={testId}
            onChange={(e) => chooseTest(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
          >
            {grouped.map((group) => (
              <optgroup key={group.key} label={group.label}>
                {group.rows.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.questionCount} questions)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}

        {selectedTest && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={selectedTest.questionCount > 0 ? "success" : "neutral"}>
              {selectedTest.questionCount} question
              {selectedTest.questionCount === 1 ? "" : "s"}
            </Badge>
            {selectedTest.isFree && <Badge tone="accent">Free test</Badge>}
          </div>
        )}
      </div>

      {/* Question list */}
      <div className="mt-6 space-y-3">
        {loadingQuestions ? (
          <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-white py-16 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading questions…
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink-300 bg-white py-16 text-center">
            <p className="font-semibold text-ink-700">No questions in this test yet</p>
            <p className="mt-1 text-sm text-ink-500">
              Bring in a CSV, Excel or PDF file, or write them one at a time.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button onClick={() => setImporting(true)} disabled={!testId}>
                <FileUp className="size-4" />
                Import a file
              </Button>
              <Button
                variant="white"
                className="border border-ink-200"
                onClick={() => setDraft({ ...blankDraft })}
                disabled={!testId}
              >
                <Plus className="size-4" />
                Add one question
              </Button>
            </div>
          </div>
        ) : (
          questions.map((q, i) => (
            <article
              key={q.id}
              className="rounded-2xl border border-ink-200 bg-white p-5 shadow-soft"
            >
              <div className="flex items-start gap-4">
                <span className="mt-0.5 w-7 shrink-0 text-sm font-bold tabular-nums text-ink-300">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{q.text}</p>

                  {q.correctIndex === null && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                      <AlertTriangle className="size-4 shrink-0" />
                      No correct answer yet — tick the right option below.
                    </p>
                  )}

                  <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {q.options.map((opt, oi) => {
                      const isCorrect = oi === q.correctIndex;
                      const unmarked = q.correctIndex === null;
                      const body = (
                        <>
                          <span className="shrink-0 font-bold">
                            {String.fromCharCode(65 + oi)}.
                          </span>
                          <span className="text-left">{opt}</span>
                          {isCorrect && (
                            <Check className="ml-auto mt-0.5 size-3.5 shrink-0" />
                          )}
                        </>
                      );

                      return (
                        <li key={oi}>
                          {unmarked ? (
                            <button
                              type="button"
                              disabled={marking === q.id}
                              onClick={() => markAnswer(q, oi)}
                              aria-label={`Mark option ${String.fromCharCode(65 + oi)} as correct`}
                              className="flex w-full items-start gap-2 rounded-lg border border-dashed border-amber-300 bg-amber-50/60 px-2.5 py-1.5 text-sm text-ink-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                            >
                              {body}
                            </button>
                          ) : (
                            <div
                              className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm ${
                                isCorrect
                                  ? "bg-emerald-50 font-semibold text-emerald-800"
                                  : "text-ink-600"
                              }`}
                            >
                              {body}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  {q.explanation && (
                    <p className="mt-3 rounded-lg bg-ink-50 p-3 text-sm text-ink-600">
                      <span className="font-semibold">Why: </span>
                      {q.explanation}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {q.subject && (
                      <Badge tone="brand">
                        {subjects.find((s) => s.id === q.subject)?.name ?? q.subject}
                      </Badge>
                    )}
                    <Badge tone="neutral">{q.difficulty}</Badge>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        id: q.id,
                        text: q.text,
                        options: [...q.options],
                        correctIndex: q.correctIndex,
                        explanation: q.explanation,
                        videoUrl: q.videoUrl ?? "",
                        subject: q.subject,
                        difficulty: q.difficulty,
                      })
                    }
                    className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                    aria-label="Edit question"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(q)}
                    className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete question"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {draft && (
        <QuestionDialog
          draft={draft}
          testId={testId}
          subjectOptions={subjectOptions}
          onClose={() => setDraft(null)}
          onSaved={async () => {
            setDraft(null);
            await Promise.all([loadQuestions(), loadTests()]);
          }}
        />
      )}

      {importing && selectedTest && (
        <ImportDialog
          testId={testId}
          testTitle={selectedTest.title}
          existingCount={selectedTest.questionCount}
          onClose={() => setImporting(false)}
          onImported={async () => {
            await Promise.all([loadQuestions(), loadTests()]);
          }}
        />
      )}
    </div>
  );
}

function QuestionDialog({
  draft,
  testId,
  subjectOptions,
  onClose,
  onSaved,
}: {
  draft: Draft;
  testId: string;
  subjectOptions: { value: string; label: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function setOption(index: number, value: string) {
    setForm((f) => {
      const options = [...f.options];
      options[index] = value;
      return { ...f, options };
    });
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const options = form.options.map((o) => o.trim()).filter(Boolean);
    if (form.correctIndex === null) {
      setError("Choose which option is the correct answer.");
      setSaving(false);
      return;
    }
    if (form.correctIndex >= options.length) {
      setError("The correct answer must be one of the options you filled in.");
      setSaving(false);
      return;
    }

    const payload = {
      testId,
      text: form.text,
      options,
      correctIndex: form.correctIndex,
      explanation: form.explanation,
      videoUrl: form.videoUrl.trim(),
      subject: form.subject,
      difficulty: form.difficulty,
    };

    const res = await fetch(
      form.id ? `/api/admin/questions/${form.id}` : "/api/admin/questions",
      {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(body.error ?? "Could not save.");
      setFields(body.fields ?? {});
      return;
    }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <form
        onSubmit={onSubmit}
        className="my-auto w-full max-w-2xl rounded-3xl border border-ink-200 bg-white shadow-lift"
      >
        <div className="flex items-center justify-between border-b border-ink-200 px-6 py-5">
          <h2 className="font-display text-lg font-extrabold text-ink-900">
            {form.id ? "Edit question" : "Add question"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-xl text-ink-400 hover:bg-ink-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-6">
          {error && <Banner tone="error">{error}</Banner>}

          <TextArea
            label="Question"
            name="text"
            rows={3}
            value={form.text}
            onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
            error={fields.text}
            placeholder="Which gate is known as the universal gate?"
          />

          <div>
            <p className="text-sm font-semibold text-ink-800">
              Options — click the circle to mark the correct one
            </p>
            <div className="mt-2 space-y-2">
              {form.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, correctIndex: i }))}
                    aria-label={`Mark option ${String.fromCharCode(65 + i)} correct`}
                    className={`grid size-9 shrink-0 place-items-center rounded-full border-2 text-sm font-bold transition-colors ${
                      form.correctIndex === i
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-ink-200 text-ink-500 hover:border-ink-300"
                    }`}
                  >
                    {form.correctIndex === i ? (
                      <Check className="size-4" />
                    ) : (
                      String.fromCharCode(65 + i)
                    )}
                  </button>
                  <input
                    value={opt}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    className="h-11 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                  />
                </div>
              ))}
            </div>
            {fields.options && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{fields.options}</p>
            )}
          </div>

          <TextArea
            label="Explanation"
            name="explanation"
            rows={3}
            value={form.explanation}
            onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))}
            error={fields.explanation}
            placeholder="Why this answer is right — and why the others are not."
            hint="Shown on the result screen. This is the part that actually teaches."
          />

          <TextInput
            label="Video solution link"
            name="videoUrl"
            value={form.videoUrl}
            onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
            error={fields.videoUrl}
            placeholder="https://youtu.be/..."
            hint="Optional. Shown as a link under the explanation."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Subject"
              name="subject"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              options={subjectOptions}
              hint="Powers the weakness report."
            />
            <Select
              label="Difficulty"
              name="difficulty"
              value={form.difficulty}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  difficulty: e.target.value as Draft["difficulty"],
                }))
              }
              options={[
                { value: "EASY", label: "Easy" },
                { value: "MEDIUM", label: "Medium" },
                { value: "HARD", label: "Hard" },
              ]}
            />
          </div>
        </div>

        <div className="flex gap-3 border-t border-ink-200 px-6 py-5">
          <Button
            type="button"
            variant="white"
            size="lg"
            className="flex-1 border border-ink-200"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" className="flex-1" disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? "Saving…" : "Save question"}
          </Button>
        </div>
      </form>
    </div>
  );
}
