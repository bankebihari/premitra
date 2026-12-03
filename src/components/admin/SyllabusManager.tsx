"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GraduationCap,
  Layers,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Banner, ListInput, Select, TextArea, TextInput, Toggle } from "./FormControls";

/* ---------------------------------------------------------------- types */

type Exam = {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  authority: string;
  intro: string;
  caveat: string;
  paperLabels: string[];
  isPublished: boolean;
  order: number;
};

type Part = {
  id: string;
  examId: string;
  part: string;
  name: string;
  slug: string;
  questions: number;
  marks: number;
  nature: string;
  scoring: boolean;
  isCore: boolean;
  blurb: string;
  topics: string[];
  order: number;
};

type PaperCount = { label: string; questions: number | null };

type Subject = {
  id: string;
  examId: string;
  name: string;
  slug: string;
  paperCounts: PaperCount[];
  trend: "up" | "down" | "steady";
  blurb: string;
  topics: string[];
  order: number;
};

type Draft<T> = Omit<T, "id"> & { id?: string };

const blankExam: Omit<Exam, "id"> = {
  name: "",
  shortName: "",
  slug: "",
  authority: "",
  intro: "",
  caveat: "",
  paperLabels: [],
  isPublished: false,
  order: 0,
};

/** Turns a title into a usable slug so the admin rarely has to type one. */
function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const TREND_ICON = { up: ArrowUp, down: ArrowDown, steady: Minus };
const TREND_CLASS = {
  up: "text-emerald-600",
  down: "text-rose-600",
  steady: "text-ink-400",
};

/* ------------------------------------------------------------- manager */

export function SyllabusManager() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingExam, setEditingExam] = useState<Draft<Exam> | null>(null);
  const [editingPart, setEditingPart] = useState<Draft<Part> | null>(null);
  const [editingSubject, setEditingSubject] = useState<Draft<Subject> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/exams");
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not load exams.");

      setExams(body.exams);
      setParts(body.parts);
      setSubjects(body.subjects);
      // Keep the current selection if it still exists, else fall back.
      setSelectedId((prev) =>
        prev && body.exams.some((e: Exam) => e.id === prev)
          ? prev
          : (body.exams[0]?.id ?? null),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load exams.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const exam = useMemo(
    () => exams.find((e) => e.id === selectedId) ?? null,
    [exams, selectedId],
  );
  const examParts = useMemo(
    () => parts.filter((p) => p.examId === selectedId),
    [parts, selectedId],
  );
  const examSubjects = useMemo(
    () => subjects.filter((s) => s.examId === selectedId),
    [subjects, selectedId],
  );

  const corePart = examParts.find((p) => p.isCore);
  const coreQuestions = corePart?.questions ?? 0;

  async function remove(kind: "exams" | "exam-parts" | "exam-subjects", id: string, label: string) {
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    setError(null);
    setNotice(null);

    const res = await fetch(`/api/admin/${kind}/${id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error ?? "Could not delete.");
      return;
    }
    if (body.message) setNotice(body.message);
    load();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Exams &amp; syllabus
          </h1>
          <p className="mt-2 max-w-xl text-ink-500">
            What the Syllabus and Exam Pattern pages show. Totals and percentages
            are worked out from the parts and subjects below, so you never have
            to keep a summary figure in step by hand.
          </p>
        </div>
        <Button size="lg" onClick={() => setEditingExam({ ...blankExam })}>
          <Plus className="size-4" />
          New exam
        </Button>
      </header>

      {error && (
        <div className="mt-6">
          <Banner tone="error">{error}</Banner>
        </div>
      )}
      {notice && (
        <div className="mt-6">
          <Banner tone="success">{notice}</Banner>
        </div>
      )}

      {loading ? (
        <div className="mt-8 flex items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-white py-20 text-ink-500">
          <Loader2 className="size-5 animate-spin" />
          Loading…
        </div>
      ) : exams.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-ink-300 bg-white py-16 text-center">
          <GraduationCap className="mx-auto size-8 text-ink-300" />
          <p className="mt-3 font-semibold text-ink-700">No exams yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">
            Add one and it appears on the Syllabus and Exam Pattern pages as soon
            as you publish it.
          </p>
        </div>
      ) : (
        <>
          {/* Exam picker — scrolls sideways rather than wrapping on a phone. */}
          <div className="-mx-4 mt-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="flex w-max gap-2">
              {exams.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setSelectedId(e.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                    e.id === selectedId
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-ink-200 bg-white text-ink-600 hover:border-brand-300"
                  }`}
                >
                  {e.shortName || e.name}
                  {!e.isPublished && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                        e.id === selectedId ? "bg-white/20" : "bg-ink-100 text-ink-500"
                      }`}
                    >
                      Draft
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {exam && (
            <>
              {/* ---- exam card ---- */}
              <section className="mt-6 rounded-3xl border border-ink-200 bg-white p-6 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-extrabold text-ink-900">
                        {exam.name}
                      </h2>
                      {exam.isPublished ? (
                        <Badge tone="success">Published</Badge>
                      ) : (
                        <Badge tone="neutral">Draft</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-ink-500">
                      <code className="font-mono">/{exam.slug}</code>
                      {exam.authority && ` · ${exam.authority}`}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <IconButton
                      label={`Edit ${exam.name}`}
                      onClick={() => setEditingExam({ ...exam })}
                    >
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton
                      label={`Delete ${exam.name}`}
                      danger
                      onClick={() => remove("exams", exam.id, exam.name)}
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </div>

                {/* Live totals, so a wrong number is visible while editing. */}
                <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 sm:grid-cols-4">
                  {[
                    {
                      label: "Questions",
                      value: examParts.reduce((n, p) => n + p.questions, 0),
                    },
                    { label: "Total marks", value: examParts.reduce((n, p) => n + p.marks, 0) },
                    {
                      label: "Merit marks",
                      value: examParts
                        .filter((p) => p.scoring)
                        .reduce((n, p) => n + p.marks, 0),
                    },
                    { label: "Subjects", value: examSubjects.length },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-white px-4 py-3 text-center">
                      <dd className="font-display text-xl font-extrabold tabular-nums text-ink-900">
                        {stat.value}
                      </dd>
                      <dt className="text-xs text-ink-500">{stat.label}</dt>
                    </div>
                  ))}
                </dl>

                {exam.paperLabels.length === 0 && (
                  <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    No past papers listed yet. Add them to this exam (for example
                    TRE 1.0, TRE 2.0, TRE 3.0) before entering subject weightage.
                  </p>
                )}
              </section>

              {/* ---- parts ---- */}
              <SectionHeader
                title="Paper parts"
                hint="The cards on the Syllabus page."
                onAdd={() =>
                  setEditingPart({
                    examId: exam.id,
                    part: `Part ${examParts.length + 1}`,
                    name: "",
                    slug: "",
                    questions: 0,
                    marks: 0,
                    nature: "",
                    scoring: true,
                    isCore: false,
                    blurb: "",
                    topics: [],
                    order: examParts.length,
                  })
                }
                addLabel="Add part"
              />

              {examParts.length === 0 ? (
                <EmptyRow>No parts yet. Add Part 1, Part 2 and so on.</EmptyRow>
              ) : (
                <ul className="mt-4 space-y-3">
                  {examParts.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center gap-4 rounded-2xl border border-ink-200 bg-white p-5 shadow-soft"
                    >
                      <div className="min-w-48 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.part && <Badge tone="neutral">{p.part}</Badge>}
                          <h3 className="font-display text-base font-bold text-ink-900">
                            {p.name}
                          </h3>
                          {p.isCore && <Badge tone="brand">Core subject</Badge>}
                          {!p.scoring && <Badge tone="accent">Qualifying</Badge>}
                        </div>
                        <p className="mt-1 text-sm text-ink-500">
                          {p.questions} questions · {p.marks} marks ·{" "}
                          {p.topics.length} topics
                        </p>
                      </div>
                      <RowActions
                        name={p.name}
                        onEdit={() => setEditingPart({ ...p })}
                        onDelete={() => remove("exam-parts", p.id, p.name)}
                      />
                    </li>
                  ))}
                </ul>
              )}

              {/* ---- subjects ---- */}
              <SectionHeader
                title="Subjects and weightage"
                hint={
                  coreQuestions > 0
                    ? `Percentages are of the ${coreQuestions}-question core part.`
                    : "Mark one part as the core subject to get percentages."
                }
                onAdd={() =>
                  setEditingSubject({
                    examId: exam.id,
                    name: "",
                    slug: "",
                    paperCounts: exam.paperLabels.map((label) => ({
                      label,
                      questions: null,
                    })),
                    trend: "steady",
                    blurb: "",
                    topics: [],
                    order: examSubjects.length,
                  })
                }
                addLabel="Add subject"
              />

              {examSubjects.length === 0 ? (
                <EmptyRow>
                  No subjects yet. These drive the weightage table and the
                  subject tags on questions.
                </EmptyRow>
              ) : (
                <ul className="mt-4 space-y-3">
                  {examSubjects.map((s) => {
                    const latest = s.paperCounts[s.paperCounts.length - 1];
                    const questions = latest?.questions ?? 0;
                    const weight =
                      coreQuestions > 0
                        ? Math.round((questions / coreQuestions) * 1000) / 10
                        : 0;
                    const TrendIcon = TREND_ICON[s.trend];

                    return (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center gap-4 rounded-2xl border border-ink-200 bg-white p-5 shadow-soft"
                      >
                        <div className="min-w-48 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-ink-900">
                              {s.name}
                            </h3>
                            <TrendIcon
                              className={`size-4 ${TREND_CLASS[s.trend]}`}
                              aria-label={`Trend: ${s.trend}`}
                            />
                          </div>
                          <p className="mt-1 text-sm text-ink-500">
                            <code className="font-mono">{s.slug}</code> ·{" "}
                            {s.topics.length} topics
                          </p>
                          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-500">
                            {s.paperCounts.map((c) => (
                              <span key={c.label}>
                                {c.label}:{" "}
                                <span className="font-semibold tabular-nums text-ink-700">
                                  {c.questions ?? "—"}
                                </span>
                              </span>
                            ))}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-display text-lg font-extrabold tabular-nums text-ink-900">
                            {weight}%
                          </p>
                          <p className="text-xs text-ink-500">
                            {questions} question{questions === 1 ? "" : "s"}
                          </p>
                        </div>

                        <RowActions
                          name={s.name}
                          onEdit={() => setEditingSubject({ ...s })}
                          onDelete={() => remove("exam-subjects", s.id, s.name)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </>
      )}

      {editingExam && (
        <ExamDialog
          draft={editingExam}
          onClose={() => setEditingExam(null)}
          onSaved={() => {
            setEditingExam(null);
            load();
          }}
        />
      )}
      {editingPart && (
        <PartDialog
          draft={editingPart}
          onClose={() => setEditingPart(null)}
          onSaved={() => {
            setEditingPart(null);
            load();
          }}
        />
      )}
      {editingSubject && exam && (
        <SubjectDialog
          draft={editingSubject}
          paperLabels={exam.paperLabels}
          onClose={() => setEditingSubject(null)}
          onSaved={(message) => {
            setEditingSubject(null);
            if (message) setNotice(message);
            load();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------- pieces */

function IconButton({
  label,
  danger,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`grid size-9 shrink-0 place-items-center rounded-xl border border-ink-200 text-ink-500 ${
        danger ? "hover:bg-rose-50 hover:text-rose-600" : "hover:bg-ink-50 hover:text-ink-800"
      }`}
    >
      {children}
    </button>
  );
}

function RowActions({
  name,
  onEdit,
  onDelete,
}: {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-2">
      <IconButton label={`Edit ${name}`} onClick={onEdit}>
        <Pencil className="size-4" />
      </IconButton>
      <IconButton label={`Delete ${name}`} danger onClick={onDelete}>
        <Trash2 className="size-4" />
      </IconButton>
    </div>
  );
}

function SectionHeader({
  title,
  hint,
  onAdd,
  addLabel,
}: {
  title: string;
  hint: string;
  onAdd: () => void;
  addLabel: string;
}) {
  return (
    <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
          <Layers className="size-4.5 text-brand-600" />
          {title}
        </h2>
        <p className="mt-1 text-sm text-ink-500">{hint}</p>
      </div>
      <Button variant="white" className="border border-ink-200" onClick={onAdd}>
        <Plus className="size-4" />
        {addLabel}
      </Button>
    </div>
  );
}

function EmptyRow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-2xl border border-dashed border-ink-300 bg-white px-6 py-8 text-center text-sm text-ink-500">
      {children}
    </p>
  );
}

/** Shared dialog chrome, so the three forms stay consistent and responsive. */
function Dialog({
  title,
  saving,
  error,
  submitLabel,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  saving: boolean;
  error: string | null;
  submitLabel: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <form
        onSubmit={onSubmit}
        className="my-auto w-full max-w-2xl rounded-3xl border border-ink-200 bg-white shadow-lift"
      >
        <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-6 py-5">
          <h2 className="min-w-0 truncate font-display text-lg font-extrabold text-ink-900">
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

        <div className="space-y-4 px-6 py-6">
          {error && <Banner tone="error">{error}</Banner>}
          {children}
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
            {saving ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** POST for a new row, PATCH for an existing one. */
async function save(
  resource: string,
  draft: { id?: string },
  payload: unknown,
): Promise<{ ok: true; message?: string } | { ok: false; error: string; fields: Record<string, string> }> {
  const res = await fetch(
    draft.id ? `/api/admin/${resource}/${draft.id}` : `/api/admin/${resource}`,
    {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: body.error ?? "Could not save.",
      fields: body.fields ?? {},
    };
  }
  return { ok: true, message: body.message };
}

/* ------------------------------------------------------------ dialogs */

function ExamDialog({
  draft,
  onClose,
  onSaved,
}: {
  draft: Draft<Exam>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const { id, ...payload } = form;
    const result = await save("exams", form, payload);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      setFields(result.fields);
      return;
    }
    onSaved();
  }

  return (
    <Dialog
      title={form.id ? `Edit ${form.name}` : "New exam"}
      saving={saving}
      error={error}
      submitLabel="Save exam"
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <TextInput
        label="Full name"
        name="name"
        value={form.name}
        onChange={(e) => {
          set("name", e.target.value);
          if (!form.id && !form.slug) set("slug", slugify(e.target.value));
        }}
        error={fields.name}
        placeholder="BPSC TRE 4.0 — Computer Science Teacher"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Short name"
          name="shortName"
          value={form.shortName}
          onChange={(e) => set("shortName", e.target.value)}
          error={fields.shortName}
          placeholder="BPSC TRE 4.0"
          hint="Used in page headings."
        />
        <TextInput
          label="URL slug"
          name="slug"
          value={form.slug}
          onChange={(e) => set("slug", e.target.value)}
          error={fields.slug}
          placeholder="bpsc-tre-4-computer-science"
        />
      </div>

      <TextInput
        label="Conducting body"
        name="authority"
        value={form.authority}
        onChange={(e) => set("authority", e.target.value)}
        error={fields.authority}
        placeholder="Bihar Public Service Commission"
        hint="Shown as the small badge above the page title."
      />

      <TextArea
        label="Introduction"
        name="intro"
        rows={3}
        value={form.intro}
        onChange={(e) => set("intro", e.target.value)}
        error={fields.intro}
        hint="One paragraph under the page title."
      />

      <TextArea
        label="Data caveat"
        name="caveat"
        rows={3}
        value={form.caveat}
        onChange={(e) => set("caveat", e.target.value)}
        error={fields.caveat}
        hint="Where the figures came from and how far to trust them. Shown above the analysis. Leave blank to hide the notice."
      />

      <ListInput
        label="Past papers compared"
        rows={4}
        value={form.paperLabels}
        onChange={(v) => set("paperLabels", v)}
        hint="One per line, oldest first — e.g. TRE 1.0, TRE 2.0, TRE 3.0. These become the columns of the weightage table."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle
          label="Published"
          description="Show on the public pages"
          checked={form.isPublished}
          onChange={(v) => set("isPublished", v)}
        />
        <TextInput
          label="Order"
          name="order"
          type="number"
          value={form.order}
          onChange={(e) => set("order", Number(e.target.value))}
          error={fields.order}
          hint="Lower shows first."
        />
      </div>
    </Dialog>
  );
}

function PartDialog({
  draft,
  onClose,
  onSaved,
}: {
  draft: Draft<Part>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const { id, ...payload } = form;
    const result = await save("exam-parts", form, payload);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      setFields(result.fields);
      return;
    }
    onSaved();
  }

  return (
    <Dialog
      title={form.id ? `Edit ${form.name}` : "New paper part"}
      saving={saving}
      error={error}
      submitLabel="Save part"
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <TextInput
          label="Label"
          name="part"
          value={form.part}
          onChange={(e) => set("part", e.target.value)}
          error={fields.part}
          placeholder="Part 1"
        />
        <TextInput
          label="Name"
          name="name"
          value={form.name}
          onChange={(e) => {
            set("name", e.target.value);
            if (!form.id && !form.slug) set("slug", slugify(e.target.value));
          }}
          error={fields.name}
          placeholder="General Studies"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <TextInput
          label="Questions"
          name="questions"
          type="number"
          min={0}
          value={form.questions}
          onChange={(e) => set("questions", Number(e.target.value))}
          error={fields.questions}
        />
        <TextInput
          label="Marks"
          name="marks"
          type="number"
          min={0}
          value={form.marks}
          onChange={(e) => set("marks", Number(e.target.value))}
          error={fields.marks}
        />
        <TextInput
          label="Slug"
          name="slug"
          value={form.slug}
          onChange={(e) => set("slug", e.target.value)}
          error={fields.slug}
          placeholder="general-studies"
        />
      </div>

      <TextInput
        label="Status"
        name="nature"
        value={form.nature}
        onChange={(e) => set("nature", e.target.value)}
        error={fields.nature}
        placeholder="Qualifying only"
        hint="Short badge beside the part, e.g. Scoring or High scoring."
      />

      <TextArea
        label="Description"
        name="blurb"
        rows={3}
        value={form.blurb}
        onChange={(e) => set("blurb", e.target.value)}
        error={fields.blurb}
      />

      <ListInput
        label="Topics"
        rows={6}
        value={form.topics}
        onChange={(v) => set("topics", v)}
        hint="One per line. Leave empty for the core part — its subjects are listed separately."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle
          label="Counts towards merit"
          description="Off for qualifying-only parts"
          checked={form.scoring}
          onChange={(v) => set("scoring", v)}
        />
        <Toggle
          label="Core subject part"
          description="Subject weightage is a share of this part"
          checked={form.isCore}
          onChange={(v) => set("isCore", v)}
        />
      </div>
    </Dialog>
  );
}

function SubjectDialog({
  draft,
  paperLabels,
  onClose,
  onSaved,
}: {
  draft: Draft<Subject>;
  paperLabels: string[];
  onClose: () => void;
  onSaved: (message?: string) => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  /* Always show one box per paper the exam lists, even for an older subject. */
  const counts = paperLabels.map((label) => ({
    label,
    questions: form.paperCounts.find((c) => c.label === label)?.questions ?? null,
  }));

  function setCount(label: string, raw: string) {
    // Empty means "not in that paper's breakdown", which is not zero.
    const questions = raw.trim() === "" ? null : Number(raw);
    set(
      "paperCounts",
      paperLabels.map((l) => ({
        label: l,
        questions:
          l === label
            ? questions
            : (form.paperCounts.find((c) => c.label === l)?.questions ?? null),
      })),
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const { id, ...rest } = form;
    const result = await save("exam-subjects", form, { ...rest, paperCounts: counts });
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      setFields(result.fields);
      return;
    }
    onSaved(result.message);
  }

  return (
    <Dialog
      title={form.id ? `Edit ${form.name}` : "New subject"}
      saving={saving}
      error={error}
      submitLabel="Save subject"
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Subject name"
          name="name"
          value={form.name}
          onChange={(e) => {
            set("name", e.target.value);
            if (!form.id && !form.slug) set("slug", slugify(e.target.value));
          }}
          error={fields.name}
          placeholder="Operating System"
        />
        <TextInput
          label="Slug"
          name="slug"
          value={form.slug}
          onChange={(e) => set("slug", e.target.value)}
          error={fields.slug}
          placeholder="operating-system"
          hint="Also the tag on every question. Changing it re-tags them."
        />
      </div>

      <div>
        <p className="text-sm font-semibold text-ink-800">Questions per paper</p>
        {paperLabels.length === 0 ? (
          <p className="mt-1.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This exam has no past papers listed yet. Add them in the exam form
            first.
          </p>
        ) : (
          <>
            <div className="mt-1.5 grid gap-3 sm:grid-cols-3">
              {counts.map((c) => (
                <TextInput
                  key={c.label}
                  label={c.label}
                  name={`paper-${c.label}`}
                  type="number"
                  min={0}
                  value={c.questions ?? ""}
                  onChange={(e) => setCount(c.label, e.target.value)}
                  placeholder="—"
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-400">
              Leave a box empty if the subject was not in that paper&rsquo;s
              breakdown. Empty is not the same as 0.
            </p>
          </>
        )}
      </div>

      <Select
        label="Trend"
        name="trend"
        value={form.trend}
        onChange={(e) => set("trend", e.target.value as Subject["trend"])}
        options={[
          { value: "up", label: "Rising" },
          { value: "steady", label: "Steady" },
          { value: "down", label: "Falling" },
        ]}
        hint="Your reading of the direction — it is not inferred from the numbers."
      />

      <TextArea
        label="Description"
        name="blurb"
        rows={3}
        value={form.blurb}
        onChange={(e) => set("blurb", e.target.value)}
        error={fields.blurb}
      />

      <ListInput
        label="Topics"
        rows={8}
        value={form.topics}
        onChange={(v) => set("topics", v)}
        hint="One per line. These are the bullet points on the Syllabus page."
      />
    </Dialog>
  );
}
