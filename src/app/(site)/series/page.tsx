import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, FileQuestion, Layers, Unlock } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getPublishedSeries } from "@/lib/series";

export const metadata: Metadata = {
  title: "Test Series",
  description:
    "Browse every test series available right now, with the stages and test counts each one contains.",
};

/*
  Always read live. A series the admin has just published has to appear here
  immediately — a cached copy is exactly how a published series ends up
  invisible to the students who paid for it.
*/
export const dynamic = "force-dynamic";

export default async function SeriesIndexPage() {
  const seriesList = await getPublishedSeries();

  return (
    <>
      <PageHero
        eyebrow="Test series"
        title="Every series available right now"
        description="Each series is listed with the stages it contains and the number of tests in each. Tests marked free are open to any registered account."
      />

      <Section>
        <Container>
          <SectionHeading align="left" eyebrow="Available now" title="Live series" />

          {seriesList.length === 0 ? (
            /*
              An empty state rather than placeholder content, so that nothing
              published cannot be mistaken for something published.
            */
            <div className="mt-10 rounded-3xl border border-dashed border-ink-300 bg-white p-12 text-center">
              <p className="font-display text-lg font-bold text-ink-800">
                No series published yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink-500">
                Series appear here as soon as they are published. Register now
                and your account will be ready when the first one opens.
              </p>
              <ButtonLink href="/register" size="lg" className="mt-6">
                Create a free account
                <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          ) : (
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
                        {series.freeTests > 0 && (
                          <Badge tone="accent">
                            {series.freeTests} free test
                            {series.freeTests === 1 ? "" : "s"}
                          </Badge>
                        )}
                      </div>

                      <h3 className="mt-5 font-display text-2xl font-extrabold leading-snug tracking-tight text-ink-900">
                        <Link
                          href={`/series/${series.slug}`}
                          className="transition-colors hover:text-brand-700"
                        >
                          {series.title}
                        </Link>
                      </h3>

                      {series.summary && (
                        <p className="mt-4 text-base leading-relaxed text-ink-500">
                          {series.summary}
                        </p>
                      )}

                      {/* Only figures the series actually has are shown. */}
                      <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-600">
                        {series.totalQuestions > 0 && (
                          <li className="flex items-center gap-2">
                            <FileQuestion className="size-4 text-brand-600" />
                            {series.totalQuestions} questions
                          </li>
                        )}
                        <li className="flex items-center gap-2">
                          <Layers className="size-4 text-brand-600" />
                          {series.totalTests} test{series.totalTests === 1 ? "" : "s"}
                        </li>
                        {series.sections.length > 0 && (
                          <li className="flex items-center gap-2">
                            <Clock className="size-4 text-brand-600" />
                            {series.sections.length} stage
                            {series.sections.length === 1 ? "" : "s"}
                          </li>
                        )}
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

                      {series.sections.length === 0 ? (
                        <p className="mt-4 text-sm text-ink-500">
                          Tests are being added to this series now.
                        </p>
                      ) : (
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
                                  {section.tests.length} test
                                  {section.tests.length === 1 ? "" : "s"}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}

                      {series.freeTests > 0 && (
                        <p className="mt-6 flex items-center gap-2 border-t border-ink-200 pt-5 text-sm font-semibold text-emerald-700">
                          <Unlock className="size-4 shrink-0" />
                          {series.freeTests} test{series.freeTests === 1 ? "" : "s"} free to
                          start
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
