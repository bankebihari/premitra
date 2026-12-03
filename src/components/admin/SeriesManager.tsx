"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  FileQuestion,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Banner, TextArea, TextInput, Toggle } from "./FormControls";
import { ImportDialog } from "./ImportDialog";

type SeriesRow = {
  id: string;
  title: string;
  slug: string;
  exam: string;
  examId: string;
  summary: string;
  description: string;
  language: string;
  isPublished: boolean;
  order: number;
  testCount: number;
  questionCount: number;
};

type TestRow = {
  id: string;
  seriesId: string;
  title: string;
  stage: string;
  description: string;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarks: number;
  isFree: boolean;
  isPreviousYear: boolean;
  year: number;
  isPublished: boolean;
  order: number;
  questionCount: number;
};

type ExamOption = { id: string; name: string };

type SeriesDraft = Omit<SeriesRow, "id" | "testCount" | "questionCount"> & { id?: string };
type TestDraft = Omit<TestRow, "id" | "questionCount"> & { id?: string };

const blankSeries: SeriesDraft = {
  title: "",
  slug: "",
  exam: "",
  examId: "",
  summary: "",
  description: "",
  language: "English + Hindi",
  isPublished: false,
  order: 0,
};

function blankTest(seriesId: string): TestDraft {
  return {
    seriesId,
    title: "",
    stage: "",
    description: "",
    durationMinutes: 30,
    marksPerQuestion: 1,
    negativeMarks: 0,
    isFree: false,
    isPreviousYear: false,
    year: 0,
    isPublished: true,
    order: 0,
  };
}

export function SeriesManager() {
  const [series, setSeries] = useState<SeriesRow[]>([]);
  const [tests, setTests] = useState<TestRow[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [seriesDraft, setSeriesDraft] = useState<SeriesDraft | null>(null);
  const [testDraft, setTestDraft] = useState<TestDraft | null>(null);
  /*
    Questions are loaded into a test from here rather than only on the
    Questions screen. Filling a new test was three screens of hunting: save
    the test, go to Questions, find it again in a list of every test in every
    series. The file is what the admin actually has in their hand.
  */
  const [importTarget, setImportTarget] = useState<TestRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t] = await Promise.all([
        fetch("/api/admin/series").then((r) => r.json()),
        fetch("/api/admin/tests").then((r) => r.json()),
      ]);
      if (s.error) throw new Error(s.error);
      if (t.error) throw new Error(t.error);
      setSeries(s.series);
      setExams(s.exams ?? []);
      setTests(t.tests);
      setExpanded((cur) => cur ?? s.series[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load series.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function removeSeries(row: SeriesRow) {
    if (!window.confirm(`Delete the series "${row.title}"?`)) return;
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/series/${row.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error ?? "Could not delete.");
      return;
    }
    load();
  }

  async function removeTest(row: TestRow) {
    if (
      !window.confirm(
        row.questionCount > 0
          ? `Delete "${row.title}"?\n\nIts ${row.questionCount} question${row.questionCount === 1 ? "" : "s"} will be deleted too.`
          : `Delete "${row.title}"?`,
      )
    )
      return;

    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/tests/${row.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error ?? "Could not delete.");
      return;
    }
    if (body.message) setNotice(body.message);
    load();
  }

  async function togglePublish(row: SeriesRow) {
    await fetch(`/api/admin/series/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !row.isPublished }),
    });
    load();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Series & tests
          </h1>
          <p className="mt-2 text-ink-500">
            Create series, add tests inside them, and control what students can see.
          </p>
        </div>
        <Button size="lg" onClick={() => setSeriesDraft({ ...blankSeries })}>
          <Plus className="size-4" />
          New series
        </Button>
      </header>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {notice && <div className="mt-6"><Banner tone="success">{notice}</Banner></div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-white py-20 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading…
          </div>
        ) : series.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink-300 bg-white py-16 text-center">
            <BookOpen className="mx-auto size-8 text-ink-300" />
            <p className="mt-3 font-semibold text-ink-700">No series yet</p>
            <p className="mt-1 text-sm text-ink-500">
              Create one, then add tests inside it.
            </p>
          </div>
        ) : (
          series.map((row) => {
            const isOpen = expanded === row.id;
            const seriesTests = tests.filter((t) => t.seriesId === row.id);

            return (
              <section
                key={row.id}
                className="overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft"
              >
                <div className="flex flex-wrap items-center gap-4 p-5">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : row.id)}
                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-ink-50"
                    aria-label={isOpen ? "Collapse" : "Expand"}
                    aria-expanded={isOpen}
                  >
                    {isOpen ? (
                      <ChevronDown className="size-4" />
                    ) : (
                      <ChevronRight className="size-4" />
                    )}
                  </button>

                  <div className="min-w-48 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-ink-900">
                        {row.title}
                      </h2>
                      <Badge tone={row.isPublished ? "success" : "neutral"}>
                        {row.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-ink-500">
                      <code className="font-mono">/series/{row.slug}</code> ·{" "}
                      {row.testCount} test{row.testCount === 1 ? "" : "s"} ·{" "}
                      {row.questionCount} question{row.questionCount === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => togglePublish(row)}
                      className="rounded-xl border border-ink-200 px-3 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50"
                    >
                      {row.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSeriesDraft({
                          id: row.id,
                          title: row.title,
                          slug: row.slug,
                          exam: row.exam,
                          examId: row.examId ?? "",
                          summary: row.summary,
                          description: row.description,
                          language: row.language,
                          isPublished: row.isPublished,
                          order: row.order,
                        })
                      }
                      className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                      aria-label={`Edit ${row.title}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSeries(row)}
                      className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${row.title}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-ink-200 bg-ink-50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                        Tests in this series
                      </h3>
                      <Button size="sm" onClick={() => setTestDraft(blankTest(row.id))}>
                        <Plus className="size-3.5" />
                        Add test
                      </Button>
                    </div>

                    {seriesTests.length === 0 ? (
                      <p className="mt-4 rounded-2xl border border-dashed border-ink-300 bg-white p-6 text-center text-sm text-ink-500">
                        No tests yet. Add the first one.
                      </p>
                    ) : (
                      <ul className="mt-4 space-y-2">
                        {seriesTests.map((test) => (
                          <li
                            key={test.id}
                            className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-200 bg-white px-4 py-3"
                          >
                            <div className="min-w-40 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-ink-900">{test.title}</p>
                                {test.isFree && <Badge tone="accent">Free</Badge>}
                                {test.isPreviousYear && (
                                  <Badge>{test.year > 0 ? test.year : "Past paper"}</Badge>
                                )}
                                {!test.isPublished && <Badge tone="neutral">Hidden</Badge>}
                                {test.questionCount === 0 && (
                                  <Badge tone="danger">No questions</Badge>
                                )}
                              </div>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-ink-500">
                                <span className="flex items-center gap-1">
                                  <FileQuestion className="size-3" />
                                  {test.questionCount} questions
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="size-3" />
                                  {test.durationMinutes} min
                                </span>
                                <span>+{test.marksPerQuestion} / −{test.negativeMarks}</span>
                                {test.stage && <span className="truncate">{test.stage}</span>}
                              </p>
                            </div>

                            <div className="flex shrink-0 flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => setImportTarget(test)}
                                className={
                                  test.questionCount === 0
                                    ? "inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                                    : "inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50"
                                }
                              >
                                <FileUp className="size-3.5" />
                                {test.questionCount === 0 ? "Add questions" : "Import"}
                              </button>
                              <Link
                                href={`/admin/questions?test=${test.id}`}
                                className="rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50"
                              >
                                {test.questionCount === 0 ? "Open" : "Questions"}
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  setTestDraft({
                                    id: test.id,
                                    seriesId: test.seriesId,
                                    title: test.title,
                                    stage: test.stage,
                                    description: test.description,
                                    durationMinutes: test.durationMinutes,
                                    marksPerQuestion: test.marksPerQuestion,
                                    negativeMarks: test.negativeMarks,
                                    isFree: test.isFree,
                                    isPreviousYear: test.isPreviousYear ?? false,
                                    year: test.year ?? 0,
                                    isPublished: test.isPublished,
                                    order: test.order,
                                  })
                                }
                                className="grid size-8 place-items-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                                aria-label={`Edit ${test.title}`}
                              >
                                <Pencil className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeTest(test)}
                                className="grid size-8 place-items-center rounded-lg border border-ink-200 text-ink-500 hover:bg-rose-50 hover:text-rose-600"
                                aria-label={`Delete ${test.title}`}
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {seriesDraft && (
        <SeriesDialog
          draft={seriesDraft}
          exams={exams}
          onClose={() => setSeriesDraft(null)}
          onSaved={() => {
            setSeriesDraft(null);
            load();
          }}
        />
      )}

      {testDraft && (
        <TestDialog
          draft={testDraft}
          onClose={() => setTestDraft(null)}
          onSaved={(created) => {
            setTestDraft(null);
            load();
            // A new test is empty and unusable until it has questions, so the
            // importer opens on the back of creating one. Editing an existing
            // test leaves it alone.
            if (created) setImportTarget(created);
          }}
        />
      )}

      {importTarget && (
        <ImportDialog
          testId={importTarget.id}
          testTitle={importTarget.title}
          existingCount={importTarget.questionCount}
          onClose={() => setImportTarget(null)}
          onImported={load}
        />
      )}
    </div>
  );
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function SeriesDialog({
  draft,
  exams,
  onClose,
  onSaved,
}: {
  draft: SeriesDraft;
  exams: ExamOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof SeriesDraft>(key: K, value: SeriesDraft[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const { id, ...payload } = form;
    const res = await fetch(id ? `/api/admin/series/${id}` : "/api/admin/series", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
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
    <Modal title={form.id ? `Edit ${form.title}` : "New series"} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="space-y-4 px-6 py-6">
          {error && <Banner tone="error">{error}</Banner>}

          <TextInput
            label="Title"
            name="title"
            value={form.title}
            onChange={(e) => {
              set("title", e.target.value);
              // Auto-fill the slug only while creating, never on edit — an
              // existing slug is a live URL.
              if (!form.id) set("slug", slugify(e.target.value));
            }}
            error={fields.title}
            placeholder="BPSC TRE 4.0 — Computer Science Teacher Test Series"
          />

          <TextInput
            label="URL slug"
            name="slug"
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            error={fields.slug}
            hint={`Public page: /series/${form.slug || "..."}`}
          />

          <div>
            <label
              htmlFor="examId"
              className="block text-sm font-semibold text-ink-800"
            >
              Exam
            </label>
            <select
              id="examId"
              value={form.examId}
              onChange={(e) => set("examId", e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-ink-200 bg-white px-3 text-[15px] text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            >
              <option value="">Not linked to an exam</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-ink-400">
              {fields.examId ? (
                <span className="font-medium text-rose-600">{fields.examId}</span>
              ) : (
                "Links this series to an exam under Exams & syllabus, so a second exam keeps its own series together."
              )}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Label shown on the card"
              name="exam"
              value={form.exam}
              onChange={(e) => set("exam", e.target.value)}
              error={fields.exam}
              placeholder="BPSC TRE 4.0 · Computer Science"
            />
            <TextInput
              label="Language"
              name="language"
              value={form.language}
              onChange={(e) => set("language", e.target.value)}
              error={fields.language}
            />
          </div>

          <TextArea
            label="Summary"
            name="summary"
            rows={2}
            value={form.summary}
            onChange={(e) => set("summary", e.target.value)}
            error={fields.summary}
            hint="One or two lines, shown on the series card."
          />

          <TextArea
            label="Description"
            name="description"
            rows={5}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            error={fields.description}
            hint="Longer copy for the series page. Blank lines separate paragraphs."
          />

          <Toggle
            label="Published"
            description="Visible to students on the public site"
            checked={form.isPublished}
            onChange={(v) => set("isPublished", v)}
          />
        </div>
        <DialogFooter saving={saving} onClose={onClose} label="Save series" />
      </form>
    </Modal>
  );
}

function TestDialog({
  draft,
  onClose,
  onSaved,
}: {
  draft: TestDraft;
  onClose: () => void;
  /** Called with the new test when one was created, and bare when edited. */
  onSaved: (created?: TestRow) => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof TestDraft>(key: K, value: TestDraft[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const { id, ...payload } = form;
    const res = await fetch(id ? `/api/admin/tests/${id}` : "/api/admin/tests", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(body.error ?? "Could not save.");
      setFields(body.fields ?? {});
      return;
    }

    onSaved(
      id ? undefined : ({ ...form, id: String(body.id), questionCount: 0 } as TestRow),
    );
  }

  return (
    <Modal title={form.id ? `Edit ${form.title}` : "New test"} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="space-y-4 px-6 py-6">
          {error && <Banner tone="error">{error}</Banner>}

          <TextInput
            label="Test title"
            name="title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            error={fields.title}
            placeholder="Digital Electronics & Logic Gates"
          />

          <TextInput
            label="Stage"
            name="stage"
            value={form.stage}
            onChange={(e) => set("stage", e.target.value)}
            error={fields.stage}
            placeholder="Stage 1 — Computer Science by subject"
            hint="Groups tests together on the series page."
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <TextInput
              label="Duration"
              name="durationMinutes"
              type="number"
              min={1}
              value={form.durationMinutes}
              onChange={(e) => set("durationMinutes", Number(e.target.value))}
              error={fields.durationMinutes}
              hint="minutes"
            />
            <TextInput
              label="Marks per question"
              name="marksPerQuestion"
              type="number"
              min={0}
              step="0.25"
              value={form.marksPerQuestion}
              onChange={(e) => set("marksPerQuestion", Number(e.target.value))}
              error={fields.marksPerQuestion}
            />
            <TextInput
              label="Negative marks"
              name="negativeMarks"
              type="number"
              min={0}
              step="0.25"
              value={form.negativeMarks}
              onChange={(e) => set("negativeMarks", Number(e.target.value))}
              error={fields.negativeMarks}
              hint="0 for BPSC TRE"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle
              label="Previous year paper"
              description="Shows in the past-papers archive"
              checked={form.isPreviousYear}
              onChange={(v) => set("isPreviousYear", v)}
            />
            <TextInput
              label="Year"
              name="year"
              type="number"
              value={String(form.year || "")}
              onChange={(e) => set("year", Number(e.target.value || 0))}
              error={fields.year}
              hint="Leave blank unless it is a past paper."
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Toggle
              label="Free test"
              description="Any signed-in user can take it"
              checked={form.isFree}
              onChange={(v) => set("isFree", v)}
            />
            <Toggle
              label="Published"
              description="Visible on the series page"
              checked={form.isPublished}
              onChange={(v) => set("isPublished", v)}
            />
          </div>
        </div>
        <DialogFooter saving={saving} onClose={onClose} label="Save test" />
      </form>
    </Modal>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <div className="my-auto w-full max-w-xl rounded-3xl border border-ink-200 bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-200 px-6 py-5">
          <h2 className="truncate font-display text-lg font-extrabold text-ink-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-ink-400 hover:bg-ink-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function DialogFooter({
  saving,
  onClose,
  label,
}: {
  saving: boolean;
  onClose: () => void;
  label: string;
}) {
  return (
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
        {saving ? "Saving…" : label}
      </Button>
    </div>
  );
}
