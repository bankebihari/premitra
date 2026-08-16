import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, FileQuestion, Layers, Lock } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { seriesList, upcomingSeries } from "@/content/series";

export const metadata: Metadata = {
  title: "Test Series",
  description:
    "Browse the available MCQ test series. The Computer Teacher recruitment series is live now, with more exams launching soon.",
};

export default function SeriesIndexPage() {
  return (
    <>
      <PageHero
        eyebrow="Test series"
        title="Test series built one exam at a time"
        description="We would rather do one series properly than ten badly. The Computer Teacher series is complete and live — the rest are being written now."
      />

      <Section>
        <Container>
          <SectionHeading
            align="left"
            eyebrow="Available now"
            title="Live series"
          />

          <div className="mt-10 space-y-6">
            {seriesList.map((series) => (
              <article
                key={series.slug}
                className="overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft transition-shadow hover:shadow-lift"
              >
                <div className="grid lg:grid-cols-[1.5fr_1fr]">
                  <div className="p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="success">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Live now
                      </Badge>
                      <Badge tone="neutral">{series.language}</Badge>
                      <Badge tone="accent">3 free tests</Badge>
                    </div>

                    <h3 className="mt-5 font-display text-2xl font-extrabold leading-snug tracking-tight text-ink-900">
                      <Link
                        href={`/series/${series.slug}`}
                        className="transition-colors hover:text-brand-700"
                      >
                        {series.title}
                      </Link>
                    </h3>

                    <p className="mt-4 text-base leading-relaxed text-ink-500">
                      {series.summary}
                    </p>

                    <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-600">
                      <li className="flex items-center gap-2">
                        <FileQuestion className="size-4 text-brand-600" />
                        {series.totalQuestions}+ questions
                      </li>
                      <li className="flex items-center gap-2">
                        <Layers className="size-4 text-brand-600" />
                        {series.totalTests} tests
                      </li>
                      <li className="flex items-center gap-2">
                        <Clock className="size-4 text-brand-600" />4 stages
                      </li>
                    </ul>

                    <ButtonLink href={`/series/${series.slug}`} size="lg" className="mt-7">
                      Explore this series
                      <ArrowRight className="size-4" />
                    </ButtonLink>
                  </div>

                  <div className="border-t border-ink-200 bg-ink-50 p-8 lg:border-l lg:border-t-0">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                      Inside the series
                    </p>
                    <ol className="mt-4 space-y-3">
                      {series.sections.map((section, i) => (
                        <li key={section.name} className="flex items-start gap-3">
                          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-brand-600 text-[11px] font-bold text-white">
                            {i + 1}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-ink-800">
                              {section.name}
                            </p>
                            <p className="text-xs text-ink-500">
                              {section.tests.length} tests
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="border-t border-ink-200 bg-white">
        <Container>
          <SectionHeading
            align="left"
            eyebrow="In progress"
            title="Series launching next"
            description="Pro — All Access includes every one of these the day it goes live, at no extra cost."
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {upcomingSeries.map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-4 rounded-3xl border border-dashed border-ink-300 bg-ink-50 p-6"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink-200 text-ink-500">
                  <Lock className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-ink-700">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-500">{item.note}</p>
                </div>
                <Badge tone="neutral" className="ml-auto shrink-0">
                  Soon
                </Badge>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
