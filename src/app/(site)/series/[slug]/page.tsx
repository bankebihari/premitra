import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Check,
  CircleCheckBig,
  Clock,
  FileQuestion,
  Layers,
  Lock,
  LogIn,
  Play,
  Unlock,
} from "lucide-react";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { PlanGrid } from "@/components/site/PlanGrid";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getSeriesBySlug } from "@/lib/series";
import { getPlans } from "@/lib/plans";
import { auth } from "@/auth";
import { getAccessState } from "@/lib/access";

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

  /*
    What this page shows depends on who is reading it. A subscriber was
    being shown a locked test list and a pitch to buy the plan they had
    already paid for, so access is resolved here and every button below
    follows from it.
  */
  const session = await auth();
  const viewer = session?.user ?? null;
  const access = viewer
    ? await getAccessState(viewer.id, series.id)
    : { hasAccess: false, subscription: null };
  const isAdmin = viewer?.role === "ADMIN";
  const unlockedAll = isAdmin || access.hasAccess;

  // The first test a viewer could actually open, for the hero button.
  const firstOpenTestId = series.sections
    .flatMap((sec) => sec.tests)
    .find((t) => t.questions > 0 && (unlockedAll || (t.free && viewer)))?.id;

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

              {unlockedAll && (
                <p className="mt-7 inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                  <CircleCheckBig className="size-4 shrink-0" />
                  {isAdmin
                    ? "Admin access — every test is open to you"
                    : `${access.subscription?.planName ?? "Your plan"} is active — every test below is unlocked`}
                </p>
              )}

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                {unlockedAll ? (
                  <>
                    {firstOpenTestId && (
                      <ButtonLink
                        href={`/test/${firstOpenTestId}`}
                        variant="secondary"
                        size="lg"
                      >
                        <Play className="size-4" />
                        Start the first test
                      </ButtonLink>
                    )}
                    <ButtonLink href="/dashboard" variant="outline-light" size="lg">
                      Go to your dashboard
                    </ButtonLink>
                  </>
                ) : (
                  <>
                    {freeCount > 0 && (
                      <ButtonLink
                        href={viewer ? "#tests" : "/register"}
                        variant="secondary"
                        size="lg"
                      >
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
                  </>
                )}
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
      <Section id="tests">
        <Container>
          <SectionHeading
            eyebrow="Test list"
            title="Every test in the series, in the order to take them"
            description={
              unlockedAll
                ? "Every test here is open to you. Pick one and start — the clock begins when the test opens."
                : "Tests marked free are open to any registered account. The rest unlock once your subscription is approved."
            }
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

                        {/* One row, four cases: open, log in, buy, or not ready. */}
                        {unlockedAll || (test.free && viewer) ? (
                          test.questions > 0 ? (
                            <ButtonLink
                              href={`/test/${test.id}`}
                              size="sm"
                              variant="primary"
                            >
                              <Play className="size-3.5" />
                              Start test
                            </ButtonLink>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-500">
                              No questions yet
                            </span>
                          )
                        ) : test.free ? (
                          <ButtonLink
                            href={`/login?callbackUrl=${encodeURIComponent(`/test/${test.id}`)}`}
                            size="sm"
                            variant="secondary"
                          >
                            <LogIn className="size-3.5" />
                            Log in to start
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

      {/* Plans — only for someone who still needs one. */}
      {!unlockedAll && (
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
      )}

      {!unlockedAll && <CtaBand />}
    </>
  );
}
