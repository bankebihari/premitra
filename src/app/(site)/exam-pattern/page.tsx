import type { Metadata } from "next";
import {
  AlertTriangle,
  Check,
  CircleSlash,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import {
  examPattern,
  markingScheme,
  noNegativeMarking,
  preparationStrategy,
} from "@/content/exam";
import { getSyllabus } from "@/lib/syllabus";
import { notFound } from "next/navigation";
import { getPublishedSeries } from "@/lib/series";

export const metadata: Metadata = {
  title: "BPSC TRE 4.0 Exam Pattern & Previous Year Analysis",
  description:
    "BPSC TRE 4.0 Computer Science Teacher exam pattern — 150 questions, three parts, no negative marking — plus topic-wise question distribution across TRE 1.0, 2.0 and 3.0.",
};

const toneStyles = {
  positive: { Icon: Check, className: "text-emerald-700 bg-emerald-50 ring-emerald-200" },
  negative: { Icon: CircleSlash, className: "text-rose-700 bg-rose-50 ring-rose-200" },
  neutral: { Icon: Minus, className: "text-ink-600 bg-ink-100 ring-ink-200" },
} as const;

const trendIcon = {
  up: { Icon: TrendingUp, className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  down: { Icon: TrendingDown, className: "bg-rose-50 text-rose-700 ring-rose-200" },
  steady: { Icon: Minus, className: "bg-ink-100 text-ink-600 ring-ink-200" },
};

/*
  The call to action points at a real published series, so this page reads
  the database per request rather than being prerendered against whatever
  existed at build time.
*/
export const dynamic = "force-dynamic";

export default async function ExamPatternPage() {
  const [published, syllabus] = await Promise.all([
    getPublishedSeries(),
    getSyllabus(),
  ]);

  // Nothing to analyse until an exam is published in the admin panel.
  if (!syllabus) notFound();

  const seriesHref = published[0] ? `/series/${published[0].slug}` : "/series";
  const { exam, parts, subjects, scoredSubjects, meta, paperLabels, trendInsights } =
    syllabus;
  const corePart = parts.find((p) => p.isCore);
  const latestLabel = paperLabels[paperLabels.length - 1] ?? "the latest paper";

  // Only subjects that appeared in at least one analysed paper.
  const comparisonRows = subjects.filter((s) =>
    s.paperCounts.some((c) => c.questions !== null),
  );

  const maxWeight = Math.max(1, ...scoredSubjects.map((x) => x.weight));

  /* Facts that are not derivable from the parts stay as copy. */
  const quickFacts = [
    { label: "Total questions", value: String(meta.totalQuestions) },
    { label: "Total marks", value: String(meta.totalMarks) },
    {
      label: "Marks that count",
      value: `${meta.meritMarks} (${parts
        .filter((p) => p.scoring)
        .map((p) => p.part)
        .filter(Boolean)
        .join(" + ")})`,
    },
    ...examPattern.meta,
  ];

  return (
    <>
      <PageHero
        eyebrow={exam.authority}
        title={`${exam.shortName} exam pattern and previous-year analysis`}
        description={exam.intro}
      />

      {exam.caveat && (
        <div className="border-b border-accent-200 bg-accent-100/60">
          <Container className="py-4">
            <p className="flex items-start gap-2.5 text-sm text-accent-600">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>{exam.caveat}</span>
            </p>
          </Container>
        </div>
      )}

      {/* Quick facts */}
      <Section>
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickFacts.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-ink-200 bg-white p-6 shadow-soft"
              >
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                  {item.label}
                </p>
                <p className="mt-2 font-display text-lg font-extrabold text-ink-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Three parts table */}
      <Section className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="Paper structure"
            title={`${meta.totalQuestions} questions, but only ${meta.meritMarks} marks decide your rank`}
            description={examPattern.note}
          />

          <div className="mt-14 overflow-x-auto rounded-3xl border border-ink-200 shadow-soft">
            <table className="w-full min-w-2xl">
              <thead>
                <tr className="bg-ink-900 text-white">
                  <th className="px-6 py-4 text-left text-sm font-bold">Part</th>
                  <th className="px-6 py-4 text-left text-sm font-bold">Subject</th>
                  <th className="px-4 py-4 text-center text-sm font-bold">Questions</th>
                  <th className="px-4 py-4 text-center text-sm font-bold">Marks</th>
                  <th className="px-6 py-4 text-left text-sm font-bold">Nature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200 bg-white">
                {parts.map((part) => (
                  <tr key={part.slug} className={part.scoring ? "" : "bg-ink-50"}>
                    <td className="px-6 py-4 text-sm font-bold text-ink-900">{part.part}</td>
                    <td className="px-6 py-4 text-[15px] text-ink-700">{part.name}</td>
                    <td className="px-4 py-4 text-center font-bold text-ink-900">
                      {part.questions}
                    </td>
                    <td className="px-4 py-4 text-center font-bold text-ink-900">
                      {part.marks}
                    </td>
                    <td className="px-6 py-4">
                      <Badge tone={part.scoring ? "success" : "neutral"}>{part.nature}</Badge>
                    </td>
                  </tr>
                ))}
                <tr className="bg-ink-900 text-white">
                  <td className="px-6 py-4 text-sm font-bold" colSpan={2}>
                    Total
                  </td>
                  <td className="px-4 py-4 text-center font-bold">
                    {meta.totalQuestions}
                  </td>
                  <td className="px-4 py-4 text-center font-bold">
                    {meta.totalMarks}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-accent-300">
                    No negative marking
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Container>
      </Section>

      {/* No negative marking */}
      <Section>
        <Container>
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 sm:p-10">
            <Badge tone="success">Biggest strategic advantage</Badge>
            <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
              {noNegativeMarking.headline}
            </h2>
            <ul className="mt-7 grid gap-4 sm:grid-cols-2">
              {noNegativeMarking.points.map((point) => (
                <li key={point} className="flex items-start gap-3 rounded-2xl bg-white p-5">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span className="text-[15px] leading-relaxed text-ink-700">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {markingScheme.map((row) => {
              const tone = toneStyles[row.tone];
              return (
                <div
                  key={row.label}
                  className="rounded-3xl border border-ink-200 bg-white p-7 text-center shadow-soft"
                >
                  <span
                    className={`mx-auto grid size-11 place-items-center rounded-full ring-1 ring-inset ${tone.className}`}
                  >
                    <tone.Icon className="size-5" />
                  </span>
                  <p className="mt-4 text-sm font-medium text-ink-500">{row.label}</p>
                  <p className="mt-1 font-display text-lg font-extrabold text-ink-900">
                    {row.value}
                  </p>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* CS distribution */}
      <Section className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow={`${corePart?.part ?? "Core"} · ${meta.coreQuestions} questions`}
            title={`Where the ${corePart?.name ?? "core subject"} marks actually are`}
            description={`Based on ${latestLabel}, the most recent paper. The two heaviest subjects together were ${
              meta.coreQuestions > 0
                ? Math.round(
                    (scoredSubjects.slice(0, 2).reduce((n, x) => n + x.questions, 0) /
                      meta.coreQuestions) *
                      100,
                  )
                : 0
            }% of the core paper.`}
          />

          <div className="mt-14 space-y-4">
            {scoredSubjects.map((section) => (
              <div
                key={section.slug}
                className="rounded-3xl border border-ink-200 bg-ink-50 p-6 sm:p-7"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-ink-900">
                    {section.name}
                  </h3>
                  <div className="flex items-center gap-3 text-sm font-semibold text-ink-600">
                    <span>{section.questions} questions</span>
                    <Badge tone="brand">{section.weight}%</Badge>
                  </div>
                </div>
                <p className="mt-2 text-sm text-ink-500">{section.blurb}</p>
                <div
                  className="mt-4 h-2.5 overflow-hidden rounded-full bg-ink-200"
                  role="img"
                  aria-label={`${section.weight} percent`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700"
                    style={{ width: `${(section.weight / maxWeight) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Year-on-year comparison */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="Previous year analysis"
            title={`How the paper has shifted across ${paperLabels.join(", ")}`}
            description={`${meta.paperCount} data point${meta.paperCount === 1 ? "" : "s"} is not a guarantee, but the direction of travel is worth planning around.`}
          />

          <div className="mt-14 overflow-x-auto rounded-3xl border border-ink-200 shadow-soft">
            <table className="w-full min-w-2xl">
              <thead>
                <tr className="bg-ink-900 text-white">
                  <th className="px-6 py-4 text-left text-sm font-bold">Subject</th>
                  {paperLabels.map((label, i) => (
                    <th
                      key={label}
                      className={`w-24 px-4 py-4 text-center text-sm font-bold ${
                        i === paperLabels.length - 1 ? "bg-brand-700" : ""
                      }`}
                    >
                      {label}
                    </th>
                  ))}
                  <th className="w-28 px-4 py-4 text-center text-sm font-bold">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200 bg-white">
                {comparisonRows.map((s) => {
                  const trend = trendIcon[s.trend];
                  return (
                    <tr key={s.slug}>
                      <td className="px-6 py-4 text-[15px] font-medium text-ink-800">
                        {s.name}
                      </td>
                      {s.paperCounts.map((count, i) => (
                        <td
                          key={count.label}
                          className={`px-4 py-4 text-center font-bold ${
                            i === s.paperCounts.length - 1
                              ? "bg-brand-50/60 text-brand-800"
                              : "text-ink-700"
                          }`}
                        >
                          {count.questions ?? <span className="text-ink-300">—</span>}
                        </td>
                      ))}
                      <td className="px-4 py-4">
                        <span
                          className={`mx-auto grid size-8 place-items-center rounded-full ring-1 ring-inset ${trend.className}`}
                        >
                          <trend.Icon className="size-4" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-center text-xs text-ink-400">
            &ldquo;—&rdquo; means the subject was not listed separately in that paper&rsquo;s
            published breakdown.
          </p>

          {/* Insights */}
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trendInsights.map((insight) => {
              const trend = trendIcon[insight.direction];
              return (
                <div
                  key={insight.title}
                  className="rounded-3xl border border-ink-200 bg-white p-6 shadow-soft"
                >
                  <span
                    className={`grid size-10 place-items-center rounded-xl ring-1 ring-inset ${trend.className}`}
                  >
                    <trend.Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-ink-900">
                    {insight.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">
                    {insight.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Strategy */}
      <Section className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="Strategy"
            title="An 18-week plan that follows the weightage"
            description="Compress it if your exam is sooner, but keep the order — it is deliberately weightage-first."
          />

          <ol className="mt-14 space-y-4">
            {preparationStrategy.map((phase) => (
              <li
                key={phase.phase}
                className="grid gap-4 rounded-3xl border border-ink-200 bg-ink-50 p-7 sm:grid-cols-[auto_1fr] sm:gap-7"
              >
                <span className="inline-flex h-fit shrink-0 items-center rounded-full bg-ink-900 px-4 py-2 text-sm font-bold text-white">
                  {phase.phase}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink-900">
                    {phase.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
                    {phase.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 text-center">
            <ButtonLink href={seriesHref} size="lg">
              Start with the heaviest subject
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
