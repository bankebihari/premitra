import type { Metadata } from "next";
import { CircleCheckBig, MessageCircle, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Accordion } from "@/components/site/Accordion";
import { PlanGrid } from "@/components/site/PlanGrid";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { subscribeSteps } from "@/content/plans";
import { getPlans } from "@/lib/plans";
import { auth } from "@/auth";
import { getAccessState } from "@/lib/access";
import { getPublishedSeries } from "@/lib/series";
import { faqGroups } from "@/content/faq";
import { site, whatsappLink } from "@/content/site";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple one-time pricing for the Computer Teacher test series. Pay over WhatsApp by UPI — no card stored and nothing renews automatically.",
};

const guarantees = [
  {
    title: "No card, ever",
    detail: "We never ask for card details. You pay by UPI, directly to us.",
  },
  {
    title: "Nothing auto-renews",
    detail: "Your access ends on the date shown in your dashboard. You renew only if you choose to.",
  },
];

/*
  Read per request: prices live in the database, and someone who has already
  paid must not be shown this page as though they had not.
*/
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const [plans, session, seriesList] = await Promise.all([
    getPlans(),
    auth(),
    getPublishedSeries(),
  ]);

  const viewer = session?.user ?? null;
  const access = viewer
    ? await getAccessState(viewer.id)
    : { hasAccess: false, subscription: null };

  const freeCount = seriesList.reduce((n, s) => n + s.freeTests, 0);
  const guaranteeList =
    freeCount > 0
      ? [
          ...guarantees,
          {
            title: "Try before you pay",
            detail: `${freeCount} complete test${freeCount === 1 ? " is" : "s are"} free on any account.`,
          },
        ]
      : guarantees;

  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title="One payment. No card. No surprises."
        description="Pick the length that matches your exam date. Everything is a one-time payment made over WhatsApp, and every plan unlocks the complete series."
      />

      {/* Plans */}
      <Section>
        <Container>
          {/* Already paid: say so plainly instead of selling again. */}
          {access.subscription && (
            <div className="mb-12 flex flex-wrap items-center gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
              <CircleCheckBig className="size-6 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-emerald-900">
                  {access.subscription.planName} is already active
                </p>
                <p className="mt-1 text-sm text-emerald-800">
                  Every published test is unlocked for you until{" "}
                  {access.subscription.expiresAt.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  . You do not need to buy anything below.
                </p>
              </div>
              <ButtonLink href="/dashboard" size="lg">
                Go to your tests
              </ButtonLink>
            </div>
          )}

          <PlanGrid plans={plans} />

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            {guaranteeList.map((g) => (
              <div
                key={g.title}
                className="flex gap-3.5 rounded-2xl border border-ink-200 bg-white p-6 shadow-soft"
              >
                <ShieldCheck className="size-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold text-ink-900">{g.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-500">{g.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* How it works */}
      <Section id="how-it-works" className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="How to subscribe"
            title="How paying over WhatsApp actually works"
            description="It sounds informal, but it is a deliberate choice. It keeps our costs down, which keeps your price down, and every payment is verified by a person."
          />

          <ol className="mt-14 grid gap-6 md:grid-cols-2">
            {subscribeSteps.map((step) => (
              <li
                key={step.step}
                className="flex gap-5 rounded-3xl border border-ink-200 bg-ink-50 p-7"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink-900 font-display text-lg font-extrabold text-white">
                  {step.step}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 rounded-3xl border border-emerald-200 bg-emerald-50 p-7 text-center">
            <MessageCircle className="mx-auto size-7 text-emerald-600" />
            <h3 className="mt-3 font-display text-lg font-bold text-ink-900">
              Have a question before you pay?
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-[15px] leading-relaxed text-ink-600">
              Message us on WhatsApp. A real person replies — usually within a few
              hours during the day.
            </p>
            <ButtonLink
              href={whatsappLink(
                `Hi ${site.name}, I have a question about the plans before I subscribe.`,
              )}
              size="lg"
              className="mt-6 bg-emerald-600 hover:bg-emerald-700"
            >
              <MessageCircle className="size-4" />
              Message on WhatsApp
            </ButtonLink>
          </div>
        </Container>
      </Section>

      {/* Payment FAQ */}
      <Section>
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="FAQ" title="Payment and access questions" />
          <div className="mt-12">
            <Accordion items={faqGroups[0].items} />
          </div>
        </Container>
      </Section>

      <CtaBand
        title="Not sure which plan? Start free."
        description="Create an account, take the three free tests, and decide once you have seen the quality for yourself."
      />
    </>
  );
}
