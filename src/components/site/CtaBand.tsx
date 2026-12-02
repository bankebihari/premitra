import { ArrowRight, MessageCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { site, whatsappLink } from "@/content/site";

export function CtaBand({
  // No count here: how many tests are free depends on what is published.
  title = "Create your account first. Decide on a plan after that.",
  description = "Create an account in under a minute. No card, no auto-renewal, nothing charged until you choose a plan and pay us directly.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <section className="py-20 sm:py-24">
      <Container>
        <div className="bg-aurora relative overflow-hidden rounded-4xl px-6 py-14 text-center shadow-lift sm:px-14 sm:py-20">
          <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white text-balance sm:text-4xl">
              {title}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-300 text-pretty sm:text-lg">
              {description}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <ButtonLink href="/register" variant="secondary" size="lg">
                Create free account
                <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink
                href={whatsappLink(
                  `Hi ${site.name}, I want to know more about the Computer Teacher test series.`,
                )}
                variant="outline-light"
                size="lg"
              >
                <MessageCircle className="size-4" />
                Ask on WhatsApp
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
