import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  FileQuestion,
  Quote,
  Star,
} from "lucide-react";
import { Hero } from "@/components/home/Hero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Accordion } from "@/components/site/Accordion";
import { PlanGrid } from "@/components/site/PlanGrid";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { coreFeatures } from "@/content/features";
import { getPublishedSeries } from "@/lib/series";
import { auth } from "@/auth";
import { getAccessState } from "@/lib/access";
import { getSyllabus } from "@/lib/syllabus";
import { subscribeSteps } from "@/content/plans";
import { getPlans } from "@/lib/plans";
import { landingFaq } from "@/content/faq";
import { testimonials } from "@/content/testimonials";

/*
  Read live rather than on a revalidation window. Prices and the featured
  series both come from the database, and a series published a minute ago
  has to be on the front page now.
*/
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [seriesList, plans, session, syllabus] = await Promise.all([
    getPublishedSeries(),
    getPlans(),
    auth(),
    getSyllabus(),
  ]);

  // The weightage strip is skipped when no exam has been published yet.
  const scoredSubjects = syllabus?.scoredSubjects ?? [];
  const coreQuestions = syllabus?.meta.coreQuestions ?? 0;

  // A signed-in subscriber should not be sold to on their own home page.
  const viewer = session?.user ?? null;
  const access = viewer ? await getAccessState(viewer.id) : { hasAccess: false };
  const subscribed = access.hasAccess || viewer?.role === "ADMIN";

  // The front page features the first published series, if there is one.
  const series = seriesList[0];
  const practiceMinutes = series
    ? series.sections.reduce(
        (n, sec) => n + sec.tests.reduce((m, t) => m + t.minutes, 0),
        0,
      )
    : 0;

  return (
    <>
      <Hero
        freeTestCount={series?.freeTests ?? 0}
        seriesHref={series ? `/series/${series.slug}` : "/series"}
        seriesTitle={series?.title}
        subscribed={subscribed}
      />

      {/* ---------- Featured series ---------- */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="The series"
            title="One exam. One complete preparation path."
            description={
              series
                ? `Everything in this series sits in ${series.sections.length} ordered stage${series.sections.length === 1 ? "" : "s"}, heaviest topic first.`
                : "Series are published from the admin panel and appear here the moment they go live."
            }
          />

          {!series ? (
            <div className="mt-14 rounded-3xl border border-dashed border-ink-300 bg-white p-12 text-center">
              <p className="font-display text-lg font-bold text-ink-800">
                No series published yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink-500">
                Create a free account now and you will be ready the day the
                first series opens.
              </p>
              <ButtonLink href="/register" size="lg" className="mt-6">
                Create a free account
                <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          ) : (
          <div className="mt-14 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            {/* Series overview card */}
            <div className="flex flex-col rounded-3xl border border-ink-200 bg-white p-8 shadow-soft">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="success">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Live now
                </Badge>
                <Badge tone="neutral">{series.language}</Badge>
              </div>

              <h3 className="mt-5 font-display text-2xl font-extrabold leading-snug tracking-tight text-ink-900">
                {series.title}
              </h3>
              <p className="mt-4 text-base leading-relaxed text-ink-500">
                {series.summary}
              </p>

              <div className="mt-7 grid grid-cols-3 gap-3">
                {[
                  { icon: FileQuestion, value: series.totalQuestions, label: "Questions" },
                  { icon: BookOpen, value: series.totalTests, label: "Tests" },
                  {
                    icon: Clock,
                    value: `${Math.round(practiceMinutes / 60)} hrs`,
                    label: "Of practice",
                  },
                ].map((m) => (
                  <div key={m.label} className="rounded-2xl bg-ink-50 p-4 text-center">
                    <m.icon className="mx-auto size-5 text-brand-600" />
                    <p className="mt-2 font-display text-lg font-extrabold text-ink-900">
                      {m.value}
                    </p>
                    <p className="text-xs font-medium text-ink-500">{m.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href={`/series/${series.slug}`} size="lg">
                  Explore the series
                  <ArrowRight className="size-4" />
                </ButtonLink>
                <ButtonLink
                  href="/syllabus"
                  variant="white"
                  size="lg"
                  className="border border-ink-200"
                >
                  View syllabus
                </ButtonLink>
              </div>
            </div>

            {/* Stage breakdown */}
            <ol className="flex flex-col gap-3">
              {series.sections.map((section, i) => (
                <li
                  key={section.name}
                  className="group flex items-center gap-4 rounded-2xl border border-ink-200 bg-white p-5 shadow-soft transition-colors hover:border-brand-300"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 font-display text-lg font-extrabold text-brand-700">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-900">{section.name}</p>
                    <p className="mt-0.5 text-sm text-ink-500">
                      {section.tests.length} test{section.tests.length === 1 ? "" : "s"} ·{" "}
                      {section.tests.reduce((n, t) => n + t.questions, 0)} questions
                    </p>
                  </div>
                  {section.tests.some((t) => t.free) && (
                    <Badge tone="accent" className="shrink-0">
                      Free test
                    </Badge>
                  )}
                </li>
              ))}
            </ol>
          </div>
          )}
        </Container>
      </Section>

      {/* ---------- What you get ---------- */}
      <Section className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="What you get"
            title="Everything that turns practice into marks"
            description="Any site can hand you a list of questions. These are the parts that actually change your score."
          />

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {coreFeatures.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-3xl border border-ink-200 bg-ink-50 p-7 transition-all duration-200 hover:-translate-y-1 hover:border-brand-200 hover:bg-white hover:shadow-lift"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-600 text-white shadow-soft transition-transform duration-200 group-hover:scale-105">
                  <Icon name={feature.icon} className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-ink-900">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">
                  {feature.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <ButtonLink href="/what-you-get" variant="white" size="lg" className="border border-ink-200">
              See the full feature list
              <ArrowUpRight className="size-4" />
            </ButtonLink>
          </div>
        </Container>
      </Section>

      {/* ---------- Syllabus preview ---------- */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-start">
            <div className="lg:sticky lg:top-28">
              <SectionHeading
                align="left"
                eyebrow="Weightage"
                title="The subjects are not equally weighted. Study accordingly."
                description={`Based on TRE 3.0, Digital Electronics and Operating System were 32 of the 80 Computer Science questions — 40% between them, while E-Commerce was 3. Every question in the series is tagged to its subject, which is what makes your weakness report trustworthy.`}
              />
              <ButtonLink href="/syllabus" size="lg" className="mt-8">
                Open the full syllabus
                <ArrowRight className="size-4" />
              </ButtonLink>
            </div>

            <div className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-lg font-bold text-ink-900">
                  Computer Science paper
                </h3>
                <span className="text-sm font-semibold text-ink-500">
                  {coreQuestions} questions
                </span>
              </div>

              <ul className="mt-6 space-y-3.5">
                {scoredSubjects.map((subject) => (
                  <li key={subject.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium text-ink-700">
                        {subject.name}
                      </span>
                      <span className="shrink-0 text-sm font-bold tabular-nums text-brand-700">
                        {subject.weight}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700"
                        style={{ width: `${(subject.weight / 20) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mt-6 border-t border-ink-200 pt-5 text-xs text-ink-400">
                Distribution from TRE 3.0, the most recent paper. Figures are from
                published analysis, not an official BPSC document.
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* ---------- How subscribing works ---------- */}
      <Section id="how-it-works" className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="Four steps from signup to your first mock"
            description="Payment happens over WhatsApp so we can verify each one personally — and so we can keep the price where it is."
          />

          <ol className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {subscribeSteps.map((step, i) => (
              <li key={step.step} className="relative">
                {/* Connector line on large screens */}
                {i < subscribeSteps.length - 1 && (
                  <span
                    className="absolute left-12 top-6 hidden h-px w-full bg-ink-200 lg:block"
                    aria-hidden
                  />
                )}
                <div className="relative">
                  <span className="grid size-12 place-items-center rounded-2xl bg-ink-900 font-display text-lg font-extrabold text-white shadow-soft">
                    {step.step}
                  </span>
                  <h3 className="mt-5 font-display text-base font-bold text-ink-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* ---------- Pricing ---------- */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="Pricing"
            title="Priced for students, not for investors"
            description="One-time payment. No card stored, no automatic renewal, and you always see your exact expiry date."
          />

          <PlanGrid plans={plans} className="mt-14" />

          <p className="mt-8 text-center text-sm text-ink-500">
            Need something different?{" "}
            <Link href="/contact" className="font-semibold text-brand-700 underline underline-offset-4">
              Talk to us
            </Link>{" "}
            about group and institute pricing.
          </p>
        </Container>
      </Section>

      {/* ---------- Testimonials ---------- */}
      <Section className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="Student feedback"
            title="What students say about the series"
          />

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {testimonials.map((t) => (
              <figure
                key={t.name}
                className="flex flex-col rounded-3xl border border-ink-200 bg-ink-50 p-7"
              >
                <Quote className="size-7 text-brand-300" />
                <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink-700">
                  {t.quote}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-ink-200 pt-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-600 font-display text-sm font-bold text-white">
                    {t.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink-900">{t.name}</p>
                    <p className="text-xs text-ink-500">{t.role}</p>
                  </div>
                  <span className="ml-auto flex gap-0.5" aria-label="5 out of 5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="size-3.5 fill-accent-400 text-accent-400" />
                    ))}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          {/* Honest labelling — remove once real reviews replace the samples. */}
          <p className="mt-8 text-center text-xs text-ink-400">
            Sample feedback shown for layout purposes. Real student reviews will
            replace these at launch.
          </p>
        </Container>
      </Section>

      {/* ---------- FAQ ---------- */}
      <Section>
        <Container className="max-w-3xl">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions students ask before paying"
          />
          <div className="mt-12">
            <Accordion items={landingFaq} />
          </div>
          <p className="mt-8 text-center text-sm text-ink-500">
            Still unsure?{" "}
            <Link href="/faq" className="font-semibold text-brand-700 underline underline-offset-4">
              Read all questions
            </Link>{" "}
            or message us on WhatsApp.
          </p>
        </Container>
      </Section>

      {!subscribed && <CtaBand />}
    </>
  );
}
