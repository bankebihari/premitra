import { ArrowRight, CheckCircle2, Clock, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { site } from "@/content/site";
import { seriesList } from "@/content/series";

const freeTestCount = seriesList[0].sections.reduce(
  (n, section) => n + section.tests.filter((t) => t.free).length,
  0,
);

const assurances = [
  `${freeTestCount} tests free forever`,
  "No card required",
  "No negative marking, like the real paper",
];

export function Hero() {
  return (
    <section className="bg-aurora relative overflow-hidden">
      <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />

      <Container className="relative pb-24 pt-16 sm:pb-28 sm:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          {/* Copy */}
          <div>
            <Badge tone="light">
              <span className="size-1.5 rounded-full bg-accent-400" />
              Now open — BPSC TRE 4.0 Computer Science
            </Badge>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white text-balance sm:text-5xl lg:text-6xl">
              Crack BPSC TRE 4.0 by{" "}
              <span className="text-gradient">studying the weightage</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-300 text-pretty">
              Digital Electronics and Operating System were 40% of the TRE 3.0
              Computer Science paper. E-Commerce was 3.75%. This test series is
              ordered by what actually gets asked — with full 150-question mocks
              and a written solution behind every answer.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/register" variant="secondary" size="lg">
                Start with {freeTestCount} free tests
                <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/series/bpsc-tre-computer-science" variant="outline-light" size="lg">
                <PlayCircle className="size-4" />
                See what&rsquo;s inside
              </ButtonLink>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
              {assurances.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-ink-300">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Exam-screen preview */}
          <ExamPreview />
        </div>
      </Container>

      {/* Curve into the next section */}
      <div className="h-10 rounded-t-[2.5rem] bg-ink-50 sm:h-14" />
    </section>
  );
}

const paletteStates = [
  { n: 1, s: "done" },
  { n: 2, s: "done" },
  { n: 3, s: "review" },
  { n: 4, s: "done" },
  { n: 5, s: "current" },
  { n: 6, s: "skip" },
  { n: 7, s: "idle" },
  { n: 8, s: "idle" },
  { n: 9, s: "done" },
  { n: 10, s: "idle" },
] as const;

const paletteClass: Record<string, string> = {
  done: "bg-emerald-500 text-white",
  review: "bg-violet-500 text-white",
  current: "bg-brand-600 text-white ring-4 ring-brand-500/30",
  skip: "bg-rose-500 text-white",
  idle: "bg-ink-100 text-ink-400",
};

const options = [
  { label: "A", text: "Random Access Memory" },
  { label: "B", text: "Read Access Memory" },
  { label: "C", text: "Rapid Access Memory" },
  { label: "D", text: "Readable Array Memory" },
];

function ExamPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      {/* Glow behind the card */}
      <div
        className="absolute -inset-6 rounded-[2.5rem] bg-brand-500/25 blur-3xl"
        aria-hidden
      />

      <div className="relative rounded-3xl border border-white/12 bg-white p-5 shadow-lift">
        {/* Test header */}
        <div className="flex items-center justify-between gap-4 border-b border-ink-200 pb-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-900">
              Full Mock Test 1
            </p>
            <p className="mt-0.5 text-xs text-ink-400">Question 5 of 150</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-sm font-bold tabular-nums text-rose-600 ring-1 ring-inset ring-rose-200">
            <Clock className="size-3.5" />
            01:47:22
          </div>
        </div>

        {/* Question */}
        <div className="pt-5">
          <p className="text-[15px] font-semibold leading-relaxed text-ink-900">
            RAM stands for which of the following?
          </p>

          <ul className="mt-4 space-y-2.5">
            {options.map((opt, i) => {
              const selected = i === 0;
              return (
                <li
                  key={opt.label}
                  className={
                    selected
                      ? "flex items-center gap-3 rounded-xl border-2 border-brand-500 bg-brand-50 px-3.5 py-3"
                      : "flex items-center gap-3 rounded-xl border-2 border-ink-200 px-3.5 py-3"
                  }
                >
                  <span
                    className={
                      selected
                        ? "grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white"
                        : "grid size-6 shrink-0 place-items-center rounded-full bg-ink-100 text-xs font-bold text-ink-500"
                    }
                  >
                    {opt.label}
                  </span>
                  <span className="text-sm font-medium text-ink-700">{opt.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Palette */}
        <div className="mt-5 rounded-2xl bg-ink-50 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">
            Question palette
          </p>
          <div className="mt-3 grid grid-cols-10 gap-1.5">
            {paletteStates.map((q) => (
              <span
                key={q.n}
                className={`grid aspect-square place-items-center rounded-lg text-[11px] font-bold ${paletteClass[q.s]}`}
              >
                {q.n}
              </span>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] font-medium text-ink-500">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-emerald-500" /> Answered
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-rose-500" /> Not answered
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-violet-500" /> Marked
            </span>
          </div>
        </div>
      </div>

      {/* Floating score chip */}
      <div className="absolute -bottom-6 -right-4 hidden rounded-2xl border border-ink-200 bg-white px-4 py-3 shadow-lift sm:block">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
          Last attempt
        </p>
        <p className="mt-1 font-display text-xl font-extrabold text-ink-900">
          124<span className="text-sm font-bold text-ink-400">/150</span>
        </p>
      </div>

      <span className="sr-only">
        A preview of the {site.name} test screen showing a timed question with an
        exam-style question palette.
      </span>
    </div>
  );
}
