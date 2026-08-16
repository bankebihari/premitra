import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Clock,
  MessageCircle,
  XCircle,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { requireUser } from "@/lib/session";
import { getAccessState } from "@/lib/access";
import { buildWhatsappLink, getSettings } from "@/lib/settings";
import { subscribeSteps } from "@/content/plans";

export const metadata = { title: "My subscription" };
export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default async function SubscriptionPage({
  searchParams,
}: PageProps<"/subscription">) {
  const user = await requireUser("/subscription");
  const [access, settings, query] = await Promise.all([
    getAccessState(user.id),
    getSettings(),
    searchParams,
  ]);

  const justSubmitted = query.submitted === "1";

  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
        My subscription
      </h1>
      <p className="mt-2 text-ink-500">
        Your current access and the status of any payment you have sent us.
      </p>

      {justSubmitted && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold text-emerald-800">Request submitted</p>
            <p className="mt-1 text-sm text-emerald-700">
              We will verify your payment and unlock your access. You do not
              need to pay or submit anything again.
            </p>
          </div>
        </div>
      )}

      {/* Current state */}
      <div className="mt-8">
        {access.subscription ? (
          <ActiveCard
            planName={access.subscription.planName}
            startsAt={access.subscription.startsAt}
            expiresAt={access.subscription.expiresAt}
            daysLeft={access.subscription.daysLeft}
          />
        ) : access.pendingRequest ? (
          <PendingCard
            planName={access.pendingRequest.planName}
            amount={access.pendingRequest.amount}
            createdAt={access.pendingRequest.createdAt}
            whatsappHref={buildWhatsappLink(
              settings.whatsappNumber,
              `Hi ${settings.brandName}, I am checking on my subscription request.\nEmail: ${user.email}`,
            )}
          />
        ) : (
          <FreeCard rejection={access.lastRejection} />
        )}
      </div>

      {!access.subscription && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-bold text-ink-900">
            How your request is processed
          </h2>
          <ol className="mt-5 space-y-4">
            {subscribeSteps.map((step) => (
              <li key={step.step} className="flex gap-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink-100 text-xs font-bold text-ink-600">
                  {step.step}
                </span>
                <div>
                  <p className="font-semibold text-ink-900">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-500">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </Container>
  );
}

function ActiveCard({
  planName,
  startsAt,
  expiresAt,
  daysLeft,
}: {
  planName: string;
  startsAt: Date;
  expiresAt: Date;
  daysLeft: number;
}) {
  const expiringSoon = daysLeft <= 7;

  return (
    <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-6 text-emerald-600" />
          <div>
            <p className="font-display text-lg font-extrabold text-ink-900">{planName}</p>
            <p className="text-sm text-emerald-700">Active — full access unlocked</p>
          </div>
        </div>
        <Badge tone={expiringSoon ? "danger" : "success"}>
          {daysLeft} day{daysLeft === 1 ? "" : "s"} left
        </Badge>
      </div>

      <dl className="mt-6 grid gap-4 border-t border-emerald-200 pt-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700/70">
            Started
          </dt>
          <dd className="mt-1 font-semibold text-ink-900">{dateFormat.format(startsAt)}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700/70">
            Expires
          </dt>
          <dd className="mt-1 flex items-center gap-1.5 font-semibold text-ink-900">
            <CalendarClock className="size-4" />
            {dateFormat.format(expiresAt)}
          </dd>
        </div>
      </dl>

      {expiringSoon && (
        <p className="mt-5 rounded-xl bg-white p-4 text-sm text-ink-600">
          Your access ends soon. Renew before the expiry date to keep your
          attempt history and continue without a gap.
        </p>
      )}

      <ButtonLink href="/dashboard" size="lg" className="mt-6">
        Go to dashboard
      </ButtonLink>
    </div>
  );
}

function PendingCard({
  planName,
  amount,
  createdAt,
  whatsappHref,
}: {
  planName: string;
  amount: number;
  createdAt: Date;
  whatsappHref: string;
}) {
  return (
    <div className="rounded-3xl border border-accent-300 bg-accent-100/60 p-7">
      <div className="flex items-center gap-3">
        <Clock className="size-6 text-accent-600" />
        <div>
          <p className="font-display text-lg font-extrabold text-ink-900">
            Waiting for approval
          </p>
          <p className="text-sm text-accent-600">
            {planName} · ₹{amount} · submitted {dateFormat.format(createdAt)}
          </p>
        </div>
      </div>

      <p className="mt-5 text-[15px] leading-relaxed text-ink-600">
        We have your request. Once we match it to the payment, your tests unlock
        automatically — you do not need to do anything else, and you should not
        pay again.
      </p>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
      >
        <MessageCircle className="size-4" />
        Ask about my request
      </a>
    </div>
  );
}

function FreeCard({
  rejection,
}: {
  rejection: { planName: string; adminNote: string; reviewedAt: Date | null } | null;
}) {
  return (
    <>
      {rejection && (
        <div className="mb-5 rounded-3xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-center gap-3">
            <XCircle className="size-5 text-rose-600" />
            <p className="font-bold text-rose-800">
              Your last request for {rejection.planName} was not approved
            </p>
          </div>
          {rejection.adminNote && (
            <p className="mt-3 rounded-xl bg-white p-4 text-sm text-ink-700">
              <span className="font-semibold">Reason: </span>
              {rejection.adminNote}
            </p>
          )}
          <p className="mt-3 text-sm text-rose-700">
            If you believe this is a mistake, message us on WhatsApp with your
            UPI reference number and we will sort it out.
          </p>
        </div>
      )}

      <div className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
        <div className="flex items-center gap-3">
          <CircleDashed className="size-5 text-ink-400" />
          <p className="font-display text-lg font-bold text-ink-900">Free account</p>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
          Three tests are open to you now. Choose a plan to unlock the rest of
          the series.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/pricing" size="lg">
            Choose a plan
          </ButtonLink>
          <Link
            href="/what-you-get"
            className="inline-flex h-13 items-center justify-center rounded-full border border-ink-200 px-7 text-base font-semibold text-ink-700 hover:bg-ink-50"
          >
            What do I get?
          </Link>
        </div>
      </div>
    </>
  );
}
