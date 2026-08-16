import { AlertTriangle } from "lucide-react";
import { PageHero } from "./PageHero";
import { Container } from "@/components/ui/Container";

export type LegalSection = { heading: string; body: string[] };

export function LegalPage({
  eyebrow,
  title,
  description,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  description: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={description} />

      {/*
        Deliberately visible: these documents are a starting draft, not legal
        advice. Leaving this banner up until a lawyer has reviewed them is the
        honest thing to do.
      */}
      <div className="border-b border-accent-200 bg-accent-100/60">
        <Container className="py-4">
          <p className="flex items-start justify-center gap-2.5 text-center text-sm text-accent-600">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="font-bold">Draft document.</strong> This is a
              starting template, not legal advice. Have it reviewed and adapted by a
              qualified professional before you accept real payments.
            </span>
          </p>
        </Container>
      </div>

      <Container className="max-w-3xl py-16 sm:py-20">
        <p className="text-sm font-medium text-ink-400">Last updated: {updated}</p>

        <div className="mt-10 space-y-10">
          {sections.map((section, i) => (
            <section key={section.heading}>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-ink-900">
                <span className="mr-2 text-ink-300">{i + 1}.</span>
                {section.heading}
              </h2>
              <div className="mt-4 space-y-3.5">
                {section.body.map((para) => (
                  <p key={para} className="text-[15px] leading-relaxed text-ink-600">
                    {para}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
