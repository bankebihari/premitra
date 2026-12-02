import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Clock, FileQuestion, Layers, Lock, Play, Unlock } from "lucide-react";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { PlanGrid } from "@/components/site/PlanGrid";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getSeriesBySlug } from "@/lib/series";
import { getPlans } from "@/lib/plans";

/*
  Rendered per request rather than prerendered. A series is published from the
  admin panel at any moment, and this page is the one students are sent to, so
  it must never serve a copy taken before that happened.
*/
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/series/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const series = await getSeriesBySlug(slug);
  if (!series) return { title: "Series not found" };
  return { title: series.shortTitle, description: series.summary };
}

export default async function SeriesDetailPage({ params }: PageProps<"/series/[slug]">) {
  const { slug } = await params;
  const series = await getSeriesBySlug(slug);
  if (!series) notFound();

  const plans = await getPlans();
  const freeCount = series.freeTests;

  return (
    <>
      {/* Hero */}
      <section className="bg-aurora relative overflow-hidden">
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
        <Container className="relative py-16 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-start">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="light">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  Live now
                </Badge>
                <Badge tone="light">{series.language}</Badge>
                {series.exam && <Badge tone="light">{series.exam}</Badge>}
              </div>

              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white text-balance sm:text-5xl">
                {series.title}
              </h1>

              {/* Falls back to the summary when no long description was written. */}
              {(series.description.length > 0
                ? series.description
                : series.summary
                  ? [series.summary]
                  : []
              ).map((para) => (
                <p key={para} className="mt-5 text-lg leading-relaxed text-ink-300 text-pretty">
                  {para}
                </p>
              ))}

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                {freeCount > 0 && (
                  <ButtonLink href="/register" variant="secondary" size="lg">
                    <Play className="size-4" />
                    Start {freeCount} free test{freeCount === 1 ? "" : "s"}
                  </ButtonLink>
                )}
                <ButtonLink
                  href="#plans"
                  variant={freeCount > 0 ? "outline-light" : "secondary"}
                  size="lg"
                >
                  See pricing
                </ButtonLink>
              </div>
            </div>

            {/* Stats card */}
            <div className="rounded-3xl border border-white/12 bg-white/5 p-7 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/50">
                At a glance
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-5">
                {[
                  { icon: FileQuestion, value: series.totalQuestions, label: "Questions" },
                  { icon: Layers, value: series.totalTests, label: "Tests" },
                  { icon: Clock, value: series.sections.length, label: "Stages" },
                  { icon: Unlock, value: freeCount, label: "Free tests" },
                ].map((m) => (
                  <div key={m.label}>
                    <m.icon className="size-5 text-accent-400" />
                    <dd className="mt-2 font-display text-2xl font-extrabold text-white">
                      {m.value}
                    </dd>
                    <dt className="text-xs font-medium text-white/50">{m.label}</dt>
                  </div>
                ))}
              </dl>

              {series.highlights.length > 0 && (
                <ul className="mt-7 space-y-3 border-t border-white/10 pt-6">
                  {series.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-sm text-ink-300">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Test list */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="Test list"
            title="Every test in the series, in the order to take them"
            description="Tests marked free are open to any registered account. The rest unlock once your subscription is approved."
          />

          {series.sections.length === 0 ? (
            <div className="mt-14 rounded-3xl border border-dashed border-ink-300 bg-white p-12 text-center">
              <p className="font-display text-lg font-bold text-ink-800">
                No tests published in this series yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink-500">
                Tests appear here as they are published. Nothing is charged for
                a series you cannot use — check the plans below before you pay.
              </p>
            </div>
          ) : (
            <div className="mt-14 space-y-8">
              {series.sections.map((section, sectionIndex) => (
                <div key={section.name}>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="flex items-center gap-3 font-display text-xl font-extrabold text-ink-900">
                      <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-sm font-extrabold text-white">
                        {sectionIndex + 1}
                      </span>
                      {section.name}
                    </h3>
                    <p className="text-sm font-medium text-ink-500">
                      {section.tests.length} test{section.tests.length === 1 ? "" : "s"} ·{" "}
                      {section.tests.reduce((n, t) => n + t.questions, 0)} questions
                    </p>
                  </div>

                  <ul className="mt-5 divide-y divide-ink-200 overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft">
                    {section.tests.map((test, testIndex) => (
                      <li
                        key={test.id}
                        className="flex flex-wrap items-center gap-4 px-6 py-4 transition-colors hover:bg-ink-50"
                      >
                        <span className="w-7 shrink-0 text-sm font-bold tabular-nums text-ink-300">
                          {String(testIndex + 1).padStart(2, "0")}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink-900">{test.title}</p>
                          <p className="mt-0.5 text-sm text-ink-500">
                            {test.questions} questions · {test.minutes} minutes
                          </p>
                        </div>

                        {test.free ? (
                          <ButtonLink href="/register" size="sm" variant="secondary">
                            <Unlock className="size-3.5" />
                            Free
                          </ButtonLink>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-500">
                            <Lock className="size-3.5" />
                            Subscribers
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Container>
      </Section>

      {/* Plans */}
      <Section id="plans" className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="Unlock the series"
            title="Choose how long you need"
            description="One-time payment over WhatsApp. No card stored, nothing renews automatically."
          />
          <PlanGrid plans={plans} className="mt-14" />
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
