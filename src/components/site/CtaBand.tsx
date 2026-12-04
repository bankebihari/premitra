"use client";

import { useSession } from "next-auth/react";
import { ArrowRight, LayoutDashboard, MessageCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { site, whatsappLink } from "@/content/site";

/**
 * The closing call to action on every marketing page.
 *
 * It knows whether anybody is signed in, because telling a student who
 * already has an account to create one is the kind of thing that makes a site
 * feel broken. The session is read on the client, the way the navbar reads
 * it: these pages are otherwise static, and making them all dynamic to
 * decide one paragraph would be a poor trade. Signed out is what the server
 * renders, so search engines and first-time visitors see the real invitation
 * rather than a placeholder.
 */
export function CtaBand({
  // No count here: how many tests are free depends on what is published.
  title = "Create your account first. Decide on a plan after that.",
  description = "Create an account in under a minute. No card, no auto-renewal, nothing charged until you choose a plan and pay us directly.",
}: {
  title?: string;
  description?: string;
}) {
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);

  /*
    A page may pass its own words, but they are all written at somebody who
    has not signed up yet — "start free", "create an account" — so for a
    student who is already in, the account-aware pair wins. It says nothing
    about plans either way, because this component cannot tell a subscriber
    from a free account and should not sell to someone who has already paid.
  */
  const heading = signedIn ? "Carry on where you left off." : title;
  const body = signedIn
    ? "Your account is ready. Pick up the tests where you left them, or ask us anything on WhatsApp."
    : description;

  return (
    <section className="py-20 sm:py-24">
      <Container>
        <div className="bg-aurora relative overflow-hidden rounded-4xl px-6 py-14 text-center shadow-lift sm:px-14 sm:py-20">
          <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white text-balance sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-300 text-pretty sm:text-lg">
              {body}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {signedIn ? (
                <ButtonLink href="/dashboard" variant="secondary" size="lg">
                  <LayoutDashboard className="size-4" />
                  Go to my dashboard
                </ButtonLink>
              ) : (
                <ButtonLink href="/register" variant="secondary" size="lg">
                  Create free account
                  <ArrowRight className="size-4" />
                </ButtonLink>
              )}
              <ButtonLink
                href={whatsappLink(`Hi ${site.name}, I want to know more about the test series.`)}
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
