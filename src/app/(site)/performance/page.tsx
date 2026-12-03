import Link from "next/link";
import { ArrowLeft, ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getPerformance } from "@/lib/performance";
import { formatDuration } from "@/lib/ranking";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "Your performance" };
export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const user = await requireUser("/performance");
  const p = await getPerformance(user.id);

  if (p.testsTaken === 0) {
    return (
      <Container className="max-w-xl py-16">
        <div className="rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-soft">
          <h1 className="font-display text-2xl font-extrabold text-ink-900">
            Nothing to report yet
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
            This page fills up once you have finished a test. It tracks your
            accuracy subject by subject, and which subjects are moving.
          </p>
          <ButtonLink href="/dashboard" size="lg" className="mt-7">
            Find a test to take
          </ButtonLink>
        </div>
      </Container>
    );
  }

  const headline = [
    { label: "Tests taken", value: String(p.testsTaken) },
    { label: "Average", value: `${p.averagePercentage}%` },
    { label: "Best", value: `${p.bestPercentage}%` },
    { label: "Accuracy", value: `${p.overallAccuracy}%` },
    {
      label: "Time spent",
      value: p.totalTimeSec > 0 ? formatDuration(p.totalTimeSec) : "—",
    },
  ];

  // The chart is drawn from the last dozen attempts; older ones compress the
  // recent trend into an unreadable smudge.
  const recent = p.timeline.slice(-12);
  const maxPct = Math.max(100, ...recent.map((r) => r.percentage));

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
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
          Your performance
        </h1>
        <p className="mt-2 max-w-2xl text-ink-500">
          Built from every test you have submitted. Practice runs and the daily
          quiz are left out, so drilling a weak subject never makes your record
          look worse.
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

      {/* What to do next, in words, before any table. */}
      {(p.weakest || p.sliding || p.improving) && (
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {p.weakest && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-rose-700">
                Work on this first
              </p>
              <p className="mt-2 font-display text-lg font-extrabold text-ink-900">
                {p.weakest.subject}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-600">
                {p.weakest.accuracy}% accuracy across {p.weakest.total} questions
                — your lowest. {p.weakest.skipped > 0 &&
                  `You also left ${p.weakest.skipped} of them blank.`}
              </p>
            </div>
          )}

          {p.strongest && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">
                Your strongest
              </p>
              <p className="mt-2 font-display text-lg font-extrabold text-ink-900">
                {p.strongest.subject}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-600">
                {p.strongest.accuracy}% accuracy across {p.strongest.total}{" "}
                questions. Keep it warm, do not spend your revision here.
              </p>
            </div>
          )}

          {p.improving && (
            <div className="flex gap-3 rounded-2xl border border-ink-200 bg-white p-6">
              <TrendingUp className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <p className="text-sm leading-relaxed text-ink-600">
                <strong className="font-bold text-ink-900">
                  {p.improving.subject}
                </strong>{" "}
                is improving — up {p.improving.delta} points in your recent
                attempts compared with your earlier ones.
              </p>
            </div>
          )}

          {p.sliding && (
            <div className="flex gap-3 rounded-2xl border border-ink-200 bg-white p-6">
              <TrendingDown className="mt-0.5 size-5 shrink-0 text-rose-600" />
              <p className="text-sm leading-relaxed text-ink-600">
                <strong className="font-bold text-ink-900">
                  {p.sliding.subject}
                </strong>{" "}
                has slipped {Math.abs(p.sliding.delta ?? 0)} points since your
                earlier attempts. Worth a revision pass.
              </p>
            </div>
          )}
        </section>
      )}

      {/* Score over time. A plain bar chart: no library, readable on a phone. */}
      {recent.length > 1 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-bold text-ink-900">
            Score over your last {recent.length} tests
          </h2>
          <div className="mt-4 rounded-2xl border border-ink-200 bg-white p-6">
            <div className="flex h-44 items-end gap-2">
              {recent.map((point) => (
                <Link
                  key={point.attemptId}
                  href={`/result/${point.attemptId}`}
                  title={`${point.title} — ${point.percentage}%`}
                  className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-bold tabular-nums text-ink-500 group-hover:text-ink-900">
                    {Math.round(point.percentage)}
                  </span>
                  <span
                    className="w-full rounded-t-md bg-brand-500 transition-colors group-hover:bg-brand-600"
                    style={{
                      height: `${Math.max(4, (point.percentage / maxPct) * 100)}%`,
                    }}
                  />
                </Link>
              ))}
            </div>
            <p className="mt-3 text-center text-xs text-ink-400">
              Oldest on the left. Tap a bar to open that result.
            </p>
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold text-ink-900">
          Every subject you have been tested on
        </h2>
        <div className="mt-4 overflow-hidden rounded-2xl border border-ink-200 bg-white">
          <ul className="divide-y divide-ink-200">
            {p.subjects.map((s) => (
              <li key={s.subject} className="px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className="min-w-0 flex-1 font-semibold text-ink-900">
                    {s.subject}
                  </p>
                  <p className="font-display text-base font-extrabold tabular-nums text-ink-900">
                    {s.accuracy}%
                  </p>
                  {s.delta !== null && s.delta !== 0 && (
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        s.delta > 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {s.delta > 0 ? "+" : ""}
                      {s.delta}
                    </p>
                  )}
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${s.accuracy}%` }}
                  />
                </div>

                <p className="mt-2 text-xs tabular-nums text-ink-500">
                  {s.correct} correct · {s.wrong} wrong · {s.skipped} skipped ·{" "}
                  {s.total} seen across {s.attempts} test
                  {s.attempts === 1 ? "" : "s"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-10">
        <ButtonLink href="/dashboard" size="lg">
          Back to your tests
          <ArrowRight className="size-4" />
        </ButtonLink>
      </div>
    </Container>
  );
}
