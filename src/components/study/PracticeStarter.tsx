"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";

const SIZES = [10, 20, 30] as const;

/**
 * Picks a subject and a length, then opens a practice set.
 *
 * The subject list comes from the syllabus rather than from the questions, so
 * a subject with nothing tagged to it yet still appears — and the API answers
 * with a plain "nothing tagged with that subject yet" instead of the student
 * wondering why their choice vanished.
 */
export function PracticeStarter({
  subjects,
}: {
  subjects: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [size, setSize] = useState<number>(20);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, size }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.error ?? "Could not start practice.");
        setStarting(false);
        return;
      }

      router.push(`/practice/${body.attemptId}`);
    } catch {
      setError("Could not start practice. Check your connection.");
      setStarting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      <label htmlFor="subject" className="block text-sm font-semibold text-ink-800">
        Subject
      </label>
      <select
        id="subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
      >
        <option value="">Everything — a mixed set</option>
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      <p className="mt-5 text-sm font-semibold text-ink-800">How many questions?</p>
      <div className="mt-2 flex gap-2">
        {SIZES.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setSize(n)}
            aria-pressed={size === n}
            className={`h-11 flex-1 rounded-xl text-sm font-bold transition-colors ${
              size === n
                ? "bg-ink-900 text-white"
                : "bg-ink-100 text-ink-700 hover:bg-ink-200"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <Button
        size="lg"
        className="mt-6 w-full"
        onClick={start}
        disabled={starting}
      >
        {starting ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
        {starting ? "Building your set…" : "Start practising"}
      </Button>

      <p className="mt-3 text-center text-xs text-ink-400">
        No timer, no rank. Practice never affects your test record.
      </p>
    </div>
  );
}
