import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { detailedFeatures } from "@/content/features";

export const metadata: Metadata = {
  title: "What You Get",
  description:
    "Everything included in a subscription — the question bank, the exam-style test experience, the analysis after each test, and how access works.",
};

const comparison = [
  { point: "Timed tests with auto-submit", free: true, paid: true },
  { point: "Exam-style question palette", free: true, paid: true },
  { point: "Written solution for every question", free: true, paid: true },
  { point: "Number of tests", free: "3", paid: "All 45" },
  { point: "Subject-wise weakness report", free: false, paid: true },
  { point: "Full attempt history", free: false, paid: true },
  { point: "Re-attempt and compare", free: false, paid: true },
  { point: "New tests added during your plan", free: false, paid: true },
  { point: "Priority WhatsApp support", free: false, paid: true },
];

function Cell({ value }: { value: boolean | string }) {
  if (value === true)
    return (
      <span className="mx-auto grid size-7 place-items-center rounded-full bg-emerald-50 text-emerald-600">
        <Check className="size-4" />
      </span>
    );
  if (value === false)
    return (
      <span className="mx-auto grid size-7 place-items-center rounded-full bg-ink-100 text-ink-300">
        <X className="size-4" />
      </span>
    );
  return <span className="text-sm font-bold text-ink-900">{value}</span>;
}

export default function WhatYouGetPage() {
  return (
    <>
      <PageHero
        eyebrow="What you get"
        title="Exactly what a subscription includes"
        description="No vague promises. Here is every part of the platform, grouped by the moment you actually use it — while studying, during a test, after a test, and day to day."
      />

      {detailedFeatures.map((group, groupIndex) => (
        <Section
          key={group.group}
          className={groupIndex % 2 === 1 ? "border-y border-ink-200 bg-white" : ""}
        >
          <Container>
            <SectionHeading
              align="left"
              eyebrow={`0${groupIndex + 1}`}
              title={group.group}
              description={group.intro}
            />

            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {group.items.map((item) => (
                <div
                  key={item.title}
                  className={`flex gap-5 rounded-3xl border border-ink-200 p-7 shadow-soft ${
                    groupIndex % 2 === 1 ? "bg-ink-50" : "bg-white"
                  }`}
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white shadow-soft">
                    <Icon name={item.icon} className="size-6" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </Section>
      ))}

      {/* Free vs paid */}
      <Section className="border-t border-ink-200 bg-white">
        <Container className="max-w-4xl">
          <SectionHeading
            eyebrow="Free vs paid"
            title="What you can do without paying anything"
            description="The free tests are not a crippled demo. They are three complete tests with full solutions, so you can judge the quality honestly."
          />

          {/* Scrolls inside itself on narrow screens so the labels stay readable. */}
          <div className="mt-12 overflow-x-auto rounded-3xl border border-ink-200 shadow-soft">
            <table className="w-full min-w-lg">
              <thead>
                <tr className="bg-ink-900 text-white">
                  <th className="px-6 py-4 text-left text-sm font-bold">Feature</th>
                  <th className="w-32 px-4 py-4 text-center text-sm font-bold">
                    Free account
                  </th>
                  <th className="w-32 bg-brand-700 px-4 py-4 text-center text-sm font-bold">
                    Subscriber
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200 bg-white">
                {comparison.map((row) => (
                  <tr key={row.point}>
                    <td className="px-6 py-4 text-[15px] text-ink-700">{row.point}</td>
                    <td className="px-4 py-4 text-center">
                      <Cell value={row.free} />
                    </td>
                    <td className="bg-brand-50/50 px-4 py-4 text-center">
                      <Cell value={row.paid} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/register" size="lg">
              Create a free account
            </ButtonLink>
            <ButtonLink href="/pricing" variant="white" size="lg" className="border border-ink-200">
              Compare plans
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
