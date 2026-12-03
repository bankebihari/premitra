"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Loader2,
  Send,
  Timer,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export type PlayerQuestion = {
  id: string;
  text: string;
  textHi: string;
  options: string[];
  /*
    Hindi options, paired with `options` by position. Empty when the question
    has none — never shortened, because a missing entry has to stay as a blank
    rather than shunt the rest onto the wrong English option.
  */
  optionsHi: string[];
  subject: string;
};

type Props = {
  attemptId: string;
  testTitle: string;
  /** Server-stamped deadline. The clock is never computed from the client. */
  expiresAt: string;
  questions: PlayerQuestion[];
  initialAnswers: {
    questionId: string;
    selectedIndex: number | null;
    markedForReview: boolean;
    timeSpentSec: number;
  }[];
  /*
    Practice and the daily quiz run on the same player with the clock taken
    off. The deadline still exists so an abandoned attempt does not stay open
    for ever, but it is never shown and never auto-submits — a countdown is
    the whole difference between practising and being tested.
  */
  untimed?: boolean;
};

type AnswerState = { selectedIndex: number | null; markedForReview: boolean };

/** How long a question has to sit unchanged before the answers are saved. */
const AUTOSAVE_DELAY_MS = 1200;

function formatClock(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function TestPlayer({
  attemptId,
  testTitle,
  expiresAt,
  questions,
  initialAnswers,
  untimed = false,
}: Props) {
  const router = useRouter();

  const deadline = useMemo(() => new Date(expiresAt).getTime(), [expiresAt]);
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.floor((deadline - Date.now()) / 1000)),
  );

  const [answers, setAnswers] = useState<Record<string, AnswerState>>(() => {
    const seed: Record<string, AnswerState> = {};
    for (const q of questions) {
      seed[q.id] = { selectedIndex: null, markedForReview: false };
    }
    // A resumed attempt restores whatever was already saved.
    for (const a of initialAnswers) {
      seed[a.questionId] = {
        selectedIndex: a.selectedIndex,
        markedForReview: a.markedForReview,
      };
    }
    return seed;
  });

  const [current, setCurrent] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));

  /*
    Time per question, in refs rather than state: it changes every second and
    nothing on screen shows it, so putting it in state would re-render the
    whole player for no visible reason.

    `shownSince` is when the question on screen was opened, `shownId` is which
    question that was. Both are needed because the flush has to credit the
    seconds to the question being left, not the one being opened.
  */
  const spentRef = useRef<Record<string, number>>(
    Object.fromEntries(initialAnswers.map((a) => [a.questionId, a.timeSpentSec ?? 0])),
  );
  /*
    Started at 0 rather than Date.now(): reading the clock during render is an
    impure call, and on the server there is no clock worth reading anyway. The
    first effect below starts it, and a flush before that reads 0 and credits
    nothing, which is the right answer for a question nobody has seen yet.
  */
  const shownSinceRef = useRef<number>(0);
  const shownIdRef = useRef<string>(questions[0]?.id ?? "");

  useEffect(() => {
    shownSinceRef.current = Date.now();
  }, []);

  /*
    Credits the elapsed seconds to whichever question was on screen and starts
    the clock again. Called when moving between questions, before every save,
    and when the tab is hidden — a student who walks away with the tab open
    must not come back having "spent" forty minutes on question three, because
    that figure is compared against the topper's.
  */
  const flushTime = useCallback(() => {
    const id = shownIdRef.current;
    const now = Date.now();
    if (id && shownSinceRef.current > 0) {
      const elapsed = Math.floor((now - shownSinceRef.current) / 1000);
      if (elapsed > 0) spentRef.current[id] = (spentRef.current[id] ?? 0) + elapsed;
    }
    shownSinceRef.current = now;
  }, []);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /*
    The submit path is reached from a timer, a button and the autosave error
    handler. A ref guards it so the attempt can only be submitted once however
    those race.
  */
  const submittedRef = useRef(false);

  /*
    The timer, the autosave and the submit handler all read the answers from
    this ref rather than from the closure they were created in, so a save that
    fires after a change cannot write back a stale set. It is kept in sync in
    an effect because writing a ref during render is not allowed.
  */
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const question = questions[current];

  // ---- saving ------------------------------------------------------------

  const persist = useCallback(async () => {
    if (submittedRef.current) return;
    flushTime();
    setSaving(true);
    try {
      const res = await fetch("/api/attempt/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          answers: questions.map((q) => ({
            questionId: q.id,
            selectedIndex: answersRef.current[q.id]?.selectedIndex ?? null,
            markedForReview: answersRef.current[q.id]?.markedForReview ?? false,
            timeSpentSec: spentRef.current[q.id] ?? 0,
          })),
        }),
      });

      if (res.ok) {
        setError(null);
        setSavedAt(new Date().toLocaleTimeString("en-IN", { hour12: false }));
        return;
      }

      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        expired?: boolean;
      };
      setError(body.error ?? "Could not save your answers.");
    } catch {
      setError("You appear to be offline. Your answers are not being saved.");
    } finally {
      setSaving(false);
    }
  }, [attemptId, questions, flushTime]);

  const submit = useCallback(
    async (auto: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);

      // Save first, so the last answer on screen is scored.
      if (!auto) await persist();

      try {
        const res = await fetch("/api/attempt/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId, auto }),
        });
        const body = (await res.json().catch(() => ({}))) as {
          attemptId?: string;
          error?: string;
        };

        if (!res.ok) {
          submittedRef.current = false;
          setSubmitting(false);
          setError(body.error ?? "Could not submit the test.");
          return;
        }

        router.replace(`/result/${body.attemptId ?? attemptId}`);
      } catch {
        submittedRef.current = false;
        setSubmitting(false);
        setError("Submit failed. Check your connection and try again.");
      }
    },
    [attemptId, persist, router],
  );

  // Debounced autosave whenever an answer changes.
  useEffect(() => {
    if (submittedRef.current) return;
    const id = setTimeout(persist, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(id);
  }, [answers, persist]);

  // ---- the clock ---------------------------------------------------------

  useEffect(() => {
    if (untimed) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) void submit(true);
    }, 1000);
    return () => clearInterval(id);
  }, [deadline, submit, untimed]);

  // Moving to another question closes the clock on the one being left.
  useEffect(() => {
    const id = questions[current]?.id;
    if (!id || id === shownIdRef.current) return;
    flushTime();
    shownIdRef.current = id;
  }, [current, questions, flushTime]);

  /*
    A hidden tab stops the clock. Without this, minimising the window or
    switching to another app would keep adding seconds to whatever question
    happened to be open, and the per-question timings would say more about a
    student's lunch break than about the question.
  */
  useEffect(() => {
    function onVisibility() {
      if (document.hidden) flushTime();
      else shownSinceRef.current = Date.now();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [flushTime]);

  // Closing the tab mid-test loses only what has not autosaved yet, but the
  // student should still be warned.
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (submittedRef.current) return;
      e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // ---- actions -----------------------------------------------------------

  function go(index: number) {
    if (index < 0 || index >= questions.length) return;
    setCurrent(index);
    setVisited((prev) => new Set(prev).add(index));
  }

  function choose(optionIndex: number) {
    setAnswers((prev) => ({
      ...prev,
      [question.id]: { ...prev[question.id], selectedIndex: optionIndex },
    }));
  }

  function clearResponse() {
    setAnswers((prev) => ({
      ...prev,
      [question.id]: { ...prev[question.id], selectedIndex: null },
    }));
  }

  function toggleMark() {
    setAnswers((prev) => ({
      ...prev,
      [question.id]: {
        ...prev[question.id],
        markedForReview: !prev[question.id]?.markedForReview,
      },
    }));
  }

  // ---- derived counts ----------------------------------------------------

  const counts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of questions) {
      const a = answers[q.id];
      if (a?.selectedIndex !== null && a?.selectedIndex !== undefined) answered += 1;
      if (a?.markedForReview) marked += 1;
    }
    return {
      answered,
      marked,
      notAnswered: questions.length - answered,
    };
  }, [answers, questions]);

  function paletteClass(index: number) {
    const a = answers[questions[index].id];
    const isAnswered = a?.selectedIndex !== null && a?.selectedIndex !== undefined;

    if (a?.markedForReview) {
      return isAnswered
        ? "bg-violet-600 text-white ring-2 ring-emerald-400"
        : "bg-violet-600 text-white";
    }
    if (isAnswered) return "bg-emerald-600 text-white";
    if (visited.has(index)) return "bg-rose-500 text-white";
    return "bg-ink-100 text-ink-600";
  }

  const lowTime = remaining <= 300;
  const selected = answers[question.id]?.selectedIndex ?? null;

  return (
    <div className="flex min-h-dvh flex-col bg-ink-50">
      {/* ---- Top bar ---- */}
      <header className="sticky top-0 z-20 border-b border-ink-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-bold text-ink-900">
              {testTitle}
            </p>
            <p className="text-xs text-ink-500">
              Question {current + 1} of {questions.length}
              {savedAt && !saving && ` · saved ${savedAt}`}
              {saving && " · saving…"}
            </p>
          </div>

          {untimed ? (
            <div className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">
              Practice · no timer
            </div>
          ) : (
            <div
              className={`flex items-center gap-2 rounded-full px-4 py-2 font-display text-lg font-extrabold tabular-nums ${
                lowTime ? "bg-rose-50 text-rose-700" : "bg-ink-100 text-ink-800"
              }`}
              role="timer"
              aria-live="off"
            >
              <Timer className="size-4" aria-hidden />
              {formatClock(remaining)}
            </div>
          )}

          <Button
            variant="primary"
            onClick={() => setConfirming(true)}
            disabled={submitting}
          >
            <Send className="size-4" />
            Submit
          </Button>
        </div>

        {error && (
          <p className="flex items-center gap-2 border-t border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 sm:px-6">
            <AlertTriangle className="size-4 shrink-0" />
            {error}
          </p>
        )}
      </header>

      {/* ---- Body ---- */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_300px]">
        {/* Question */}
        <main className="flex flex-col rounded-2xl border border-ink-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-6 py-4">
            <span className="font-display text-sm font-bold text-ink-900">
              Question {current + 1}
            </span>
            {question.subject && (
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                {question.subject}
              </span>
            )}
          </div>

          <div className="flex-1 px-6 py-6">
            <p className="text-lg leading-relaxed text-ink-900">{question.text}</p>
            {question.textHi && (
              <p className="mt-3 text-lg leading-relaxed text-ink-600">
                {question.textHi}
              </p>
            )}

            <ul className="mt-7 space-y-3">
              {question.options.map((option, i) => {
                const isChosen = selected === i;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => choose(i)}
                      aria-pressed={isChosen}
                      className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                        isChosen
                          ? "border-brand-600 bg-brand-50"
                          : "border-ink-200 bg-white hover:border-brand-300 hover:bg-ink-50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                          isChosen
                            ? "bg-brand-600 text-white"
                            : "bg-ink-100 text-ink-600"
                        }`}
                      >
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-[15px] leading-relaxed text-ink-800">
                        {option}
                        {question.optionsHi?.[i] && (
                          <span className="mt-0.5 block text-ink-500">
                            {question.optionsHi[i]}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 border-t border-ink-200 px-6 py-4">
            <Button variant="ghost" onClick={toggleMark}>
              <Flag
                className={`size-4 ${
                  answers[question.id]?.markedForReview ? "text-violet-600" : ""
                }`}
              />
              {answers[question.id]?.markedForReview ? "Unmark" : "Mark for review"}
            </Button>
            <Button variant="ghost" onClick={clearResponse} disabled={selected === null}>
              <X className="size-4" />
              Clear response
            </Button>

            <div className="ml-auto flex gap-3">
              <Button
                variant="white"
                onClick={() => go(current - 1)}
                disabled={current === 0}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  current === questions.length - 1 ? setConfirming(true) : go(current + 1)
                }
              >
                {current === questions.length - 1 ? "Save & finish" : "Save & next"}
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </main>

        {/* Palette */}
        <aside className="rounded-2xl border border-ink-200 bg-white lg:sticky lg:top-24 lg:self-start">
          <p className="border-b border-ink-200 px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
            Question palette
          </p>

          <div className="grid grid-cols-6 gap-2 px-5 py-5 sm:grid-cols-8 lg:grid-cols-5">
            {questions.map((q, i) => (
              <button
                key={q.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to question ${i + 1}`}
                aria-current={i === current}
                className={`grid size-9 place-items-center rounded-lg text-sm font-bold tabular-nums transition-transform hover:scale-105 ${paletteClass(
                  i,
                )} ${i === current ? "ring-2 ring-ink-900 ring-offset-2" : ""}`}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <dl className="space-y-2 border-t border-ink-200 px-5 py-4 text-sm">
            {[
              { className: "bg-emerald-600", label: "Answered", value: counts.answered },
              { className: "bg-rose-500", label: "Not answered", value: counts.notAnswered },
              { className: "bg-violet-600", label: "Marked", value: counts.marked },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className={`size-3.5 rounded ${row.className}`} aria-hidden />
                <dt className="text-ink-600">{row.label}</dt>
                <dd className="ml-auto font-semibold tabular-nums text-ink-900">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      {/* ---- Submit confirmation ---- */}
      {confirming && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-ink-900/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-title"
            className="w-full max-w-md rounded-2xl bg-white p-7 shadow-lift"
          >
            <h2 id="submit-title" className="font-display text-xl font-extrabold text-ink-900">
              Submit this test?
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
              You cannot return to it afterwards.
            </p>

            <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Answered", value: counts.answered },
                { label: "Not answered", value: counts.notAnswered },
                { label: "Marked", value: counts.marked },
              ].map((row) => (
                <div key={row.label} className="rounded-xl bg-ink-50 px-3 py-4">
                  <dd className="font-display text-xl font-extrabold text-ink-900">
                    {row.value}
                  </dd>
                  <dt className="mt-1 text-xs text-ink-500">{row.label}</dt>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row-reverse">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                onClick={() => void submit(false)}
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                Yes, submit
              </Button>
              <Button
                variant="white"
                size="lg"
                className="flex-1 border border-ink-200"
                onClick={() => setConfirming(false)}
                disabled={submitting}
              >
                Keep working
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
