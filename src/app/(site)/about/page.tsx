import type { Metadata } from "next";
import { Compass, HeartHandshake, ScrollText, Wrench } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "About Us",
  description: `Why ${site.name} exists, how we build the question bank, and what we promise students.`,
};

const principles = [
  {
    icon: Compass,
    title: "One exam, done properly",
    detail:
      "It is easy to list twenty exams on a homepage and cover none of them well. We are building one complete series first, and we will only add the next one when this one is genuinely finished.",
  },
  {
    icon: ScrollText,
    title: "Every question is written, not scraped",
    detail:
      "Questions are written against the official syllabus and tagged to a unit. That tagging is what lets us tell you which topic is costing you marks, instead of just handing you a score.",
  },
  {
    icon: Wrench,
    title: "The solution matters more than the score",
    detail:
      "A test that only tells you that you were wrong has wasted your time. Every question carries a written explanation of why the right answer is right.",
  },
  {
    icon: HeartHandshake,
    title: "Priced for a student's pocket",
    detail:
      "Manual UPI payment over WhatsApp keeps our costs low, and we pass that on. No card is stored, nothing renews behind your back, and your expiry date is always visible.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={`Why ${site.name} exists`}
        description="Most aspirants fail the Computer Teacher paper not because they do not know the subject, but because they have never practised it under a clock, in the paper's own format, with honest feedback afterwards. That gap is the whole reason we built this."
      />

      <Section>
        <Container className="max-w-3xl">
          <div className="space-y-6 text-lg leading-relaxed text-ink-600">
            <p>
              If you are preparing for a Computer Teacher or Computer Instructor
              post, you have probably noticed the same problem we did. The syllabus
              is enormous and spans everything from logic gates to teaching
              pedagogy, but the practice material available is either a photocopied
              question bank with no explanations, or a generic quiz app that has
              never seen the actual paper.
            </p>
            <p>
              So the score you get from practising tells you almost nothing. You
              cannot tell whether you are slow or inaccurate. You cannot tell whether
              your marks are being eaten by DBMS or by pedagogy. And you certainly
              cannot tell whether you would finish 150 questions inside two and a
              half hours, because you have never once tried.
            </p>
            <p className="font-semibold text-ink-900">
              We built the thing we wished existed: a test series that behaves like
              the exam, and a report afterwards that tells you what to fix tonight.
            </p>
          </div>
        </Container>
      </Section>

      <Section className="border-y border-ink-200 bg-white">
        <Container>
          <SectionHeading
            eyebrow="How we work"
            title="Four things we hold ourselves to"
          />

          <div className="mt-14 grid gap-5 sm:grid-cols-2">
            {principles.map((p) => (
              <div
                key={p.title}
                className="rounded-3xl border border-ink-200 bg-ink-50 p-7 shadow-soft"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-600 text-white shadow-soft">
                  <p.icon className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-ink-900">
                  {p.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">
                  {p.detail}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <div className="rounded-3xl border border-ink-200 bg-white p-8 shadow-soft sm:p-10">
            <h2 className="font-display text-xl font-extrabold text-ink-900">
              What we are not
            </h2>
            <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink-600">
              <li>
                We are not affiliated with any government recruitment board, and we
                cannot influence any selection process.
              </li>
              <li>
                We do not guarantee selection. Nobody honestly can. What we can
                promise is practice that matches the paper and feedback you can act
                on.
              </li>
              <li>
                We do not sell your data, and we do not send you promotional
                messages you did not ask for.
              </li>
              <li>
                Any date, pattern or vacancy figure on this site should always be
                cross-checked against the official notification for your state.
              </li>
            </ul>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
