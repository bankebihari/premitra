import { ArrowRight, CheckCircle2, ChevronRight, Clock, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { site, trustStats } from "@/content/site";

/*
  Light hero in the idiom of the big Indian exam-prep sites: pale tint, dark
  type, the preparation journey spelled out, and the figures stated up front.
  The figures are the checkable ones this series can actually stand behind -
  paper facts, not invented student counts.
*/
const journey = ["Learn", "Practice", "Improve", "Succeed"];

type HeroProps = {
  /** Title of the featured series, when one is published. */
  seriesTitle?: string;
  /** True when the viewer already has access; they get no sales pitch. */
  subscribed?: boolean;
  /** Free tests actually published right now; 0 when there are none. */
  freeTestCount?: number;
  /** Where the secondary button goes — a real series, or the index. */
  seriesHref?: string;
};

/*
  The counts come from the database through the page, never from bundled
  content, so the hero cannot advertise tests that are not published.
*/
export function Hero({
  freeTestCount = 0,
  seriesHref = "/series",
  seriesTitle,
  subscribed = false,
}: HeroProps) {
  const assurances = subscribed
    ? [
        "Your plan is active",
        "Every published test unlocked",
        "No negative marking, like the real paper",
      ]
    : [
    freeTestCount > 0
      ? `${freeTestCount} test${freeTestCount === 1 ? "" : "s"} free forever`
      : "Free account, no card required",
    "No card required",
    "No negative marking, like the real paper",
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-brand-50 to-ink-50">

      <Container className="relative pb-24 pt-16 sm:pb-28 sm:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          {/* Copy */}
          <div>
            <Badge tone="brand">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {seriesTitle ? `Now open — ${seriesTitle}` : "Register now — series opening soon"}
            </Badge>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink-900 text-balance sm:text-5xl lg:text-6xl">
              One destination for{" "}
              <span className="block text-brand-600">BPSC TRE 4.0 Computer Science</span>
            </h1>

            <ul className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2">
              {journey.map((step, i) => (
                <li key={step} className="flex items-center gap-2">
                  {i > 0 && <ChevronRight className="size-4 text-brand-400" aria-hidden />}
                  <span className="text-base font-semibold text-ink-700">{step}</span>
                </li>
              ))}
            </ul>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-600 text-pretty">
              Digital Electronics and Operating System were 40% of the TRE 3.0
              Computer Science paper. E-Commerce was 3.75%. This test series is
              ordered by what actually gets asked — with full 150-question mocks
              and a written solution behind every answer.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink
                href={subscribed ? "/dashboard" : "/register"}
                variant="primary"
                size="lg"
              >
                {subscribed
                  ? "Go to your tests"
                  : freeTestCount > 0
                    ? `Start with ${freeTestCount} free test${freeTestCount === 1 ? "" : "s"}`
                    : "Create a free account"}
                <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink
                href={seriesHref}
                variant="white"
                size="lg"
                className="border border-ink-200"
              >
                <PlayCircle className="size-4" />
                See what&rsquo;s inside
              </ButtonLink>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
              {assurances.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-ink-600">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Exam-screen preview */}
          <ExamPreview />
        </div>

        <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 sm:mt-20 lg:grid-cols-4">
          {trustStats.map((stat) => (
            <div key={stat.label} className="bg-white px-5 py-6 text-center">
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-display text-3xl font-extrabold tabular-nums text-ink-900">
                  {stat.value}
                </span>
                <span className="mt-1 block text-sm text-ink-500">{stat.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Container>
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
        className="absolute -inset-6 rounded-[2.5rem] bg-brand-400/15 blur-3xl"
        aria-hidden
      />

      <div className="relative rounded-3xl border border-ink-200 bg-white p-5 shadow-lift">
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
