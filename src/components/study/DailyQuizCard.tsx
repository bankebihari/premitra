"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheckBig, Flame, Loader2, Sparkles } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";

/**
 * The daily quiz, on the dashboard where it will actually be seen.
 *
 * Deliberately the first thing on the page: the streak only works if the quiz
 * is the first thing a returning student meets, not something they have to go
 * looking for.
 */
export function DailyQuizCard({
  current,
  longest,
  doneToday,
  todayAttemptId,
  size,
  ready,
}: {
  current: number;
  longest: number;
  doneToday: boolean;
  todayAttemptId: string | null;
  size: number;
  /** False when nothing is published to build today's set from. */
  ready: boolean;
}) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/daily/start", { method: "POST" });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.error ?? "Could not open today's quiz.");
        setStarting(false);
        return;
      }

      router.push(
        body.alreadySubmitted ? `/result/${body.attemptId}` : `/practice/${body.attemptId}`,
      );
    } catch {
      setError("Could not open today's quiz. Check your connection.");
      setStarting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl border border-ink-900 bg-ink-900 p-6 text-white sm:p-7">
      <div className="min-w-0 flex-1">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-white/60">
          <Sparkles className="size-3.5" />
          Daily quiz
        </p>

        <p className="mt-2 font-display text-xl font-extrabold">
          {doneToday
            ? "Done for today"
            : ready
              ? `${size} questions, two minutes`
              : "No quiz today"}
        </p>

        <p className="mt-1 text-sm leading-relaxed text-white/70">
          {doneToday
            ? current > 1
              ? `${current} days in a row. Come back tomorrow to keep it going.`
              : "Come back tomorrow to start a streak."
            : !ready
              ? // Said before the tap rather than after it: a button that
                // always fails is worse than one that is plainly not ready.
                "Today's set has not been published yet. Check back a little later."
              : current > 0
                ? `You are ${current} day${current === 1 ? "" : "s"} in. Keep it alive.`
                : "A short set drawn from the whole syllabus. Builds the habit."}
        </p>

        {error && <p className="mt-2 text-sm font-medium text-rose-300">{error}</p>}
      </div>

      {current > 0 && (
        <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3">
          <Flame className="size-5 text-amber-400" />
          <div>
            <p className="font-display text-xl font-extrabold tabular-nums leading-none">
              {current}
            </p>
            <p className="mt-0.5 text-[11px] uppercase tracking-wide text-white/60">
              day streak
            </p>
          </div>
          {longest > current && (
            <p className="ml-2 border-l border-white/20 pl-3 text-[11px] leading-tight text-white/50">
              best
              <br />
              <span className="font-bold tabular-nums text-white/80">{longest}</span>
            </p>
          )}
        </div>
      )}

      {doneToday && todayAttemptId ? (
        <ButtonLink href={`/result/${todayAttemptId}`} variant="white" size="lg">
          <CircleCheckBig className="size-4" />
          See how you did
        </ButtonLink>
      ) : (
        <Button
          variant="white"
          size="lg"
          onClick={start}
          disabled={starting || !ready}
          title={ready ? undefined : "Today's quiz has not been published yet."}
        >
          {starting && <Loader2 className="size-4 animate-spin" />}
          {starting ? "Opening…" : "Start today's quiz"}
        </Button>
      )}
    </div>
  );
}
