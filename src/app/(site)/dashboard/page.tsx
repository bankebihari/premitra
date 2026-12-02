import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Lock } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { requireUser } from "@/lib/session";
import { getAccessState } from "@/lib/access";
import { getPublishedSeries } from "@/lib/series";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const access = await getAccessState(user.id);

  /*
    Every published series, not a hardcoded one. The figures below are what
    a subscription actually unlocks, so they have to be counted from the
    tests that exist.
  */
  const seriesList = await getPublishedSeries();
  const totalTests = seriesList.reduce((n, s) => n + s.totalTests, 0);
  const freeTests = seriesList.flatMap((s) =>
    s.sections.flatMap((sec) => sec.tests.filter((t) => t.free)),
  );
  const paidTests = totalTests - freeTests.length;

  return (
    <Container className="py-12 sm:py-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Hello, {user.name?.split(" ")[0] ?? "there"}
          </h1>
          <p className="mt-2 text-ink-500">{user.email}</p>
        </div>
        {access.subscription ? (
          <Badge tone="success">
            Active · {access.subscription.daysLeft} days left
          </Badge>
        ) : access.pendingRequest ? (
          <Badge tone="accent">Approval pending</Badge>
        ) : (
          <Badge tone="neutral">No active subscription</Badge>
        )}
      </header>

      {/* Subscription status */}
      <div className="mt-8 rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">
              Your subscription
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-500">
              {access.subscription
                ? `${access.subscription.planName} is active. All ${totalTests} test${totalTests === 1 ? "" : "s"} are unlocked until ${access.subscription.expiresAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`
                : access.pendingRequest
                  ? `We have your payment request for ${access.pendingRequest.planName}. Your tests unlock as soon as we verify it.`
                  : `You are on a free account. ${freeTests.length} test${freeTests.length === 1 ? "" : "s"} ${freeTests.length === 1 ? "is" : "are"} open to you now; the remaining ${paidTests} unlock once a plan is approved.`}
            </p>
          </div>
          <ButtonLink
            href={access.subscription || access.pendingRequest ? "/subscription" : "/pricing"}
            size="lg"
          >
            {access.subscription || access.pendingRequest ? "View subscription" : "See plans"}
            <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
      </div>

      {/* Free tests */}
      <section className="mt-10">
        <h2 className="font-display text-lg font-bold text-ink-900">
          Free tests available to you
        </h2>
        {freeTests.length === 0 ? (
          <p className="mt-4 rounded-3xl border border-dashed border-ink-300 bg-white p-8 text-center text-sm text-ink-500">
            No free tests are published at the moment.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-ink-200 overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft">
            {freeTests.map((test) => (
              <li key={test.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <BookOpen className="size-5 shrink-0 text-brand-600" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{test.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-500">
                    <Clock className="size-3.5" />
                    {test.questions} questions · {test.minutes} minutes
                  </p>
                </div>
                <Badge tone="accent">Free</Badge>
              </li>
            ))}
          </ul>
        )}

        {/*
          Honest about state: the quiz engine is Phase 5, so there is nothing to
          click into yet. Better to say so than to ship a dead button.
        */}
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-500">
          <Lock className="size-4" />
          The test player is being built next — these will become clickable then.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold text-ink-900">Attempt history</h2>
        <div className="mt-4 rounded-3xl border border-dashed border-ink-300 bg-white p-10 text-center">
          <p className="font-semibold text-ink-700">No attempts yet</p>
          <p className="mt-1 text-sm text-ink-500">
            Your scores and subject-wise analysis will appear here once you take
            your first test.
          </p>
          <Link
            href="/series"
            className="mt-4 inline-block text-sm font-semibold text-brand-700 underline underline-offset-4"
          >
            Browse the series
          </Link>
        </div>
      </section>
    </Container>
  );
}
