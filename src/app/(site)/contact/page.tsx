import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { CtaBand } from "@/components/site/CtaBand";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { site, whatsappLink } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${site.name} on WhatsApp, by phone or by email.`,
};

const reasons = [
  {
    title: "Payment or approval not going through",
    message: `Hi ${site.name}, I paid for a plan but my access is not active yet.`,
  },
  {
    title: "A doubt in a question or solution",
    message: `Hi ${site.name}, I have a doubt in one of the test solutions.`,
  },
  {
    title: "Institute or group pricing",
    message: `Hi ${site.name}, I run a coaching institute and want group pricing.`,
  },
  {
    title: "Something else",
    message: `Hi ${site.name}, I have a question.`,
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Talk to a person, not a ticket queue"
        description="WhatsApp is the fastest way to reach us and the one we check most. Email and phone work too."
      />

      <Section>
        <Container>
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            {/* Primary — WhatsApp */}
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 sm:p-10">
              <span className="grid size-12 place-items-center rounded-2xl bg-emerald-600 text-white shadow-soft">
                <MessageCircle className="size-6" />
              </span>
              <h2 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink-900">
                WhatsApp us
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-600">
                Pick the reason closest to yours and the message will open already
                written. Replies usually come within a few hours during the day.
              </p>

              <ul className="mt-7 space-y-3">
                {reasons.map((reason) => (
                  <li key={reason.title}>
                    <a
                      href={whatsappLink(reason.message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-white px-5 py-4 text-sm font-semibold text-ink-800 transition-colors hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      {reason.title}
                      <MessageCircle className="size-4 shrink-0 text-emerald-600" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Other channels */}
            <div className="flex flex-col gap-4">
              {[
                {
                  icon: Phone,
                  label: "Phone",
                  value: site.phoneDisplay,
                  href: `tel:${site.phoneDisplay.replace(/\s/g, "")}`,
                },
                {
                  icon: Mail,
                  label: "Email",
                  value: site.supportEmail,
                  href: `mailto:${site.supportEmail}`,
                },
                { icon: MapPin, label: "Location", value: site.addressLine },
                {
                  icon: Clock,
                  label: "Support hours",
                  value: "Monday to Saturday, 9 am – 8 pm IST",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-start gap-4 rounded-3xl border border-ink-200 bg-white p-6 shadow-soft"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                    <item.icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                      {item.label}
                    </p>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="mt-1 block font-semibold break-words text-ink-900 hover:text-brand-700"
                      >
                        {item.value}
                      </a>
                    ) : (
                      <p className="mt-1 font-semibold text-ink-900">{item.value}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-ink-200 bg-white">
        <Container className="max-w-3xl">
          <SectionHeading
            eyebrow="Before you message"
            title="Two things that get you a faster answer"
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <div className="rounded-3xl border border-ink-200 bg-ink-50 p-7">
              <h3 className="font-display text-lg font-bold text-ink-900">
                For payment issues
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">
                Send your registered email address and the UPI reference or UTR
                number of the payment. With those two, we can find and approve it
                immediately.
              </p>
            </div>
            <div className="rounded-3xl border border-ink-200 bg-ink-50 p-7">
              <h3 className="font-display text-lg font-bold text-ink-900">
                For a doubt in a question
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">
                Send the test name and question number, or just a screenshot. If a
                question turns out to be wrong we fix it and tell you.
              </p>
            </div>
          </div>

          <div className="mt-10 text-center">
            <ButtonLink href="/faq" variant="white" size="lg" className="border border-ink-200">
              Check the FAQ first
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
