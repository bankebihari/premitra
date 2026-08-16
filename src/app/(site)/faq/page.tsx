import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Accordion } from "@/components/site/Accordion";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { faqGroups } from "@/content/faq";
import { site, whatsappLink } from "@/content/site";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about payment, access, the test series, and using your account on any device.",
};

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Questions, answered honestly"
        description="If something here is unclear or your question is missing, message us on WhatsApp and we will add it to this page."
      />

      {faqGroups.map((group, i) => (
        <Section
          key={group.group}
          className={i % 2 === 1 ? "border-y border-ink-200 bg-white" : ""}
        >
          <Container className="max-w-3xl">
            <SectionHeading align="left" eyebrow={`0${i + 1}`} title={group.group} />
            <div className="mt-10">
              <Accordion items={group.items} defaultOpen={null} />
            </div>
          </Container>
        </Section>
      ))}

      <Section>
        <Container className="max-w-3xl">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center sm:p-12">
            <MessageCircle className="mx-auto size-8 text-emerald-600" />
            <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink-900">
              Still have a question?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-ink-600">
              Ask us directly on WhatsApp. We answer payment, access and content
              questions ourselves — no ticket system, no bot.
            </p>
            <ButtonLink
              href={whatsappLink(`Hi ${site.name}, I have a question:`)}
              size="lg"
              className="mt-7 bg-emerald-600 hover:bg-emerald-700"
            >
              <MessageCircle className="size-4" />
              Ask on WhatsApp
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
