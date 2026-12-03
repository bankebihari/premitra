import type { Metadata } from "next";
import { AlertTriangle, CircleDot, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getPublishedSeries } from "@/lib/series";
import { getSyllabus } from "@/lib/syllabus";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "BPSC TRE 4.0 Computer Science Syllabus",
  description:
    "Complete BPSC TRE 4.0 Computer Science Teacher syllabus — all three parts, subject-wise weightage from TRE 1.0, 2.0 and 3.0, and every topic listed.",
};

const trendIcon = {
  up: { Icon: TrendingUp, className: "text-emerald-600", label: "Rising" },
  down: { Icon: TrendingDown, className: "text-rose-600", label: "Falling" },
  steady: { Icon: Minus, className: "text-ink-400", label: "Steady" },
};

/*
  The call to action points at a real published series, so this page reads
  the database per request rather than being prerendered against whatever
  existed at build time.
*/
export const dynamic = "force-dynamic";

export default async function SyllabusPage() {
  const [published, syllabus] = await Promise.all([
    getPublishedSeries(),
    getSyllabus(),
  ]);

  // Nothing to describe until an exam is published in the admin panel.
  if (!syllabus) notFound();

  const seriesHref = published[0] ? `/series/${published[0].slug}` : "/series";
  const { exam, parts, scoredSubjects, supportingSubjects, meta } = syllabus;
  const corePart = parts.find((p) => p.isCore);
  const otherParts = parts.filter((p) => !p.isCore);

  /*
    The weightage bars are scaled against the heaviest subject rather than a
    fixed maximum, so they stay readable whatever the figures become.
  */
  const maxWeight = Math.max(1, ...scoredSubjects.map((x) => x.weight));

  return (
    <>
      <PageHero
        eyebrow={exam.name}
        title="The full syllabus, weighted by what actually gets asked"
        description={`${meta.totalQuestions} questions across ${parts.length} part${parts.length === 1 ? "" : "s"}. Only ${meta.meritMarks} marks count towards merit. Inside ${corePart?.name ?? "the core subject"} the ${meta.scoredSubjects} subjects are nowhere near equally weighted — this page shows you exactly where the marks are.`}
      >
        <div className="flex flex-wrap gap-3">
          <a
            href="#parts"
            className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10"
          >
            Paper structure
          </a>
          <a
            href="#computer-science"
            className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10"
          >
            Computer Science
          </a>
          <a
            href="#other-parts"
            className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10"
          >
            GS & Language
          </a>
        </div>
      </PageHero>

      {/* Source honesty — hidden when the admin has not written a caveat. */}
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

      {/* Three parts */}
      <Section id="parts">
        <Container>
          <SectionHeading
            eyebrow="Paper structure"
            title={`${parts.length} part${parts.length === 1 ? "" : "s"}, but only ${parts.filter((p) => p.scoring).length} decide your rank`}
            description={`${meta.totalMarks - meta.meritMarks} of the ${meta.totalMarks} marks are qualifying only. Clear those, then put your hours into the ${meta.meritMarks} that actually count.`}
          />

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {parts.map((part) => (
              <div
                key={part.slug}
                className={`rounded-3xl border p-7 shadow-soft ${
                  part.scoring
                    ? "border-brand-200 bg-white"
                    : "border-ink-200 bg-ink-100/60"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <Badge tone={part.scoring ? "brand" : "neutral"}>{part.part}</Badge>
                  <Badge tone={part.scoring ? "success" : "neutral"}>{part.nature}</Badge>
                </div>

                <h3 className="mt-5 font-display text-lg font-bold leading-snug text-ink-900">
                  {part.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-4 border-y border-ink-200 py-4">
                  <div>
                    <p className="font-display text-2xl font-extrabold text-ink-900">
                      {part.questions}
                    </p>
                    <p className="text-xs font-medium text-ink-500">questions</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold text-ink-900">
                      {part.marks}
                    </p>
                    <p className="text-xs font-medium text-ink-500">marks</p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-ink-500">{part.blurb}</p>

                {part.topics.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {part.topics.map((t) => (
                      <li
                        key={t}
                        className="rounded-lg bg-ink-100 px-2 py-1 text-xs font-medium text-ink-600"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-ink-900 px-7 py-5 text-center">
            <p className="text-sm font-semibold text-white">
              {meta.totalQuestions} questions · {meta.totalMarks} marks ·{" "}
              <span className="text-accent-300">
                {meta.meritMarks} marks count towards merit
              </span>{" "}
              · No negative marking
            </p>
          </div>
        </Container>
      </Section>

      {/* Computer Science subjects */}
      <Section id="computer-science" className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow={`${corePart?.part ?? "Core"} · ${meta.coreQuestions} marks`}
            title={`${corePart?.name ?? "The core subject"}, ordered by real weightage`}
            description={`Question counts from the last ${meta.paperCount} paper${meta.paperCount === 1 ? "" : "s"}. Study top-down: the two heaviest subjects alone were ${scoredSubjects.slice(0, 2).reduce((n, x) => n + x.questions, 0)} of ${meta.coreQuestions} questions in ${syllabus.paperLabels[syllabus.paperLabels.length - 1] ?? "the latest paper"}.`}
          />

          <div className="mt-14 space-y-5">
            {scoredSubjects.map((subject, index) => {
              const trend = trendIcon[subject.trend];
              return (
                <article
                  key={subject.slug}
                  className="rounded-3xl border border-ink-200 bg-ink-50 p-7 shadow-soft"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 font-display text-sm font-extrabold text-white">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold leading-tight text-ink-900">
                          {subject.name}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                          {subject.blurb}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <div className="text-right">
                        <p className="font-display text-2xl font-extrabold text-brand-700">
                          {subject.weight}%
                        </p>
                        <p className="text-xs font-medium text-ink-500">
                          {subject.questions} questions
                        </p>
                      </div>
                      <span
                        className={`flex items-center gap-1 text-xs font-bold ${trend.className}`}
                        title={trend.label}
                      >
                        <trend.Icon className="size-4" />
                        {trend.label}
                      </span>
                    </div>
                  </div>

                  {/* Weight bar */}
                  <div
                    className="mt-4 h-2 overflow-hidden rounded-full bg-ink-200"
                    role="img"
                    aria-label={`${subject.weight} percent of the core paper`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700"
                      style={{ width: `${(subject.weight / maxWeight) * 100}%` }}
                    />
                  </div>

                  {/* Past papers */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {subject.paperCounts.map((count) => (
                      <span
                        key={count.label}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-ink-600 ring-1 ring-inset ring-ink-200"
                      >
                        {count.label}:{" "}
                        {count.questions === null ? (
                          <span className="text-ink-400">not listed</span>
                        ) : (
                          <span className="text-ink-900">{count.questions} Q</span>
                        )}
                      </span>
                    ))}
                  </div>

                  <ul className="mt-5 grid gap-2 border-t border-ink-200 pt-5 sm:grid-cols-2">
                    {subject.topics.map((topic) => (
                      <li
                        key={topic}
                        className="flex items-start gap-2.5 text-sm text-ink-600"
                      >
                        <CircleDot className="mt-1 size-3.5 shrink-0 text-brand-400" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          {/* Supporting topics */}
          <div className="mt-12">
            <h3 className="font-display text-xl font-extrabold text-ink-900">
              Also in the TRE 4.0 syllabus
            </h3>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-500">
              These appear in the official subject list but not in the TRE 3.0 question
              breakdown. Cover them so nothing surprises you — but after the subjects above.
            </p>

            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {supportingSubjects.map((subject) => (
                <div
                  key={subject.slug}
                  className="rounded-3xl border border-dashed border-ink-300 bg-ink-50 p-6"
                >
                  <h4 className="font-display text-base font-bold text-ink-800">
                    {subject.name}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">
                    {subject.blurb}
                  </p>
                  <ul className="mt-4 space-y-1.5">
                    {subject.topics.map((topic) => (
                      <li key={topic} className="text-xs text-ink-600">
                        · {topic}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* GS + Language */}
      <Section id="other-parts">
        <Container>
          <SectionHeading
            eyebrow="Parts 1 & 2"
            title={`The ${otherParts.reduce((n, p) => n + p.questions, 0)} questions outside ${corePart?.name ?? "the core subject"}`}
            description={otherParts
              .map(
                (p) =>
                  `${p.name} is ${p.marks} marks ${p.scoring ? "of pure merit" : "that do not count — but you still have to clear it"}.`,
              )
              .join(" ")}
          />

          <div className="mt-14 grid gap-6 lg:grid-cols-2">
            {otherParts
              .map((part) => (
                <div
                  key={part.slug}
                  className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft"
                >
                  <div className="flex items-center gap-3">
                    <Badge tone={part.scoring ? "brand" : "neutral"}>{part.part}</Badge>
                    <Badge tone={part.scoring ? "success" : "danger"}>
                      {part.scoring ? "Counts towards merit" : "Qualifying only"}
                    </Badge>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-extrabold text-ink-900">
                    {part.name}
                  </h3>
                  <p className="mt-2 text-sm text-ink-500">
                    {part.questions} questions · {part.marks} marks
                  </p>
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-600">
                    {part.blurb}
                  </p>
                  <ul className="mt-5 grid gap-2 border-t border-ink-200 pt-5 sm:grid-cols-2">
                    {part.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2.5 text-sm text-ink-600">
                        <CircleDot className="mt-1 size-3.5 shrink-0 text-brand-400" />
                        {topic}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        </Container>
      </Section>

      <Section className="border-t border-ink-200 bg-white">
        <Container>
          <div className="rounded-3xl border border-ink-200 bg-ink-50 p-8 text-center sm:p-12">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
              Knowing the weightage is step one. Practising it is step two.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-500">
              Every subject above has its own test, sized to how many questions it
              actually carries, plus full 150-question mocks in the real TRE pattern.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink href={seriesHref} size="lg">
                See the matching tests
              </ButtonLink>
              <ButtonLink
                href="/exam-pattern"
                variant="white"
                size="lg"
                className="border border-ink-200"
              >
                Exam pattern & trends
              </ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
