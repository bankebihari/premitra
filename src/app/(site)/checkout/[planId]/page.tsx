import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Clock, MessageCircle, ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CopyField } from "@/components/checkout/CopyField";
import { requireUser } from "@/lib/session";
import { getPlanBySlug } from "@/lib/plans";
import { buildWhatsappLink, getSettings } from "@/lib/settings";
import { getAccessState } from "@/lib/access";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/checkout/[planId]">) {
  const { planId } = await params;
  const plan = await getPlanBySlug(planId);
  return { title: plan ? `Checkout — ${plan.name}` : "Checkout" };
}

export default async function CheckoutPage({ params }: PageProps<"/checkout/[planId]">) {
  const { planId } = await params;
  const user = await requireUser(`/checkout/${planId}`);

  const [plan, settings, access] = await Promise.all([
    getPlanBySlug(planId),
    getSettings(),
    getAccessState(user.id),
  ]);

  if (!plan) notFound();

  // Already waiting on us — send them to the status page instead of letting
  // them file a second request.
  if (access.pendingRequest) redirect("/subscription");

  const message =
    `Hi ${settings.brandName}, I want to subscribe.\n\n` +
    `Plan: ${plan.name} (₹${plan.price} for ${plan.durationLabel})\n` +
    `Name: ${user.name}\n` +
    `Email: ${user.email}\n` +
    `User ID: ${user.id}\n\n` +
    `Please send me the UPI details.`;

  const whatsappHref = buildWhatsappLink(settings.whatsappNumber, message);

  return (
    <Container className="max-w-5xl py-12 sm:py-16">
      <Link
        href="/pricing"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="size-4" />
        Back to plans
      </Link>

      <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
        Complete your subscription
      </h1>
      <p className="mt-2 text-ink-500">
        Two steps: pay us by UPI, then tell us you have paid.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {/* Left — plan + payment details */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <div className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                  Your plan
                </p>
                <h2 className="mt-1.5 font-display text-xl font-extrabold text-ink-900">
                  {plan.name}
                </h2>
              </div>
              {plan.popular && <Badge tone="brand">Most popular</Badge>}
            </div>

            <div className="mt-5 flex items-baseline gap-2 border-t border-ink-200 pt-5">
              <span className="font-display text-4xl font-extrabold tracking-tight text-ink-900">
                ₹{plan.price}
              </span>
              {plan.mrp > plan.price && (
                <span className="text-base text-ink-400 line-through">₹{plan.mrp}</span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-ink-500">
              {plan.durationLabel} of access · one-time payment
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-ink-200 pt-5">
              {plan.features.slice(0, 5).map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-ink-600">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {/* Step 1 */}
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-7">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 font-display text-sm font-extrabold text-white">
                1
              </span>
              <h2 className="font-display text-lg font-bold text-ink-900">
                Pay ₹{plan.price} by UPI
              </h2>
            </div>

            {settings.upiId ? (
              <div className="mt-5 space-y-4">
                <CopyField label="UPI ID" value={settings.upiId} />
                {settings.upiName && (
                  <p className="text-sm text-ink-600">
                    Payee name: <strong className="font-semibold">{settings.upiName}</strong>
                  </p>
                )}
                <CopyField label="Amount" value={String(plan.price)} />
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-relaxed text-ink-600">
                Message us on WhatsApp and we will send you the UPI ID right
                away. Use the button below — your plan and amount are already
                filled into the message.
              </p>
            )}

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-base font-semibold text-white shadow-soft transition-colors hover:bg-emerald-700"
            >
              <MessageCircle className="size-5" />
              Pay on WhatsApp
            </a>
            <p className="mt-3 text-xs leading-relaxed text-ink-600">
              Opens WhatsApp with your name, plan and user ID already written,
              so we can match your payment to your account.
            </p>
          </div>
        </div>

        {/* Right — step 2 */}
        <div className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink-900 font-display text-sm font-extrabold text-white">
              2
            </span>
            <h2 className="font-display text-lg font-bold text-ink-900">
              Tell us you have paid
            </h2>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
            Fill this in <strong className="font-semibold text-ink-700">after</strong>{" "}
            making the payment. We verify it and unlock your access.
          </p>

          <div className="mt-6">
            <CheckoutForm
              planSlug={plan.id}
              planPrice={plan.price}
              defaultPayerName={user.name ?? ""}
            />
          </div>

          <div className="mt-7 space-y-3 border-t border-ink-200 pt-6">
            <p className="flex items-start gap-2.5 text-sm text-ink-500">
              <Clock className="mt-0.5 size-4 shrink-0 text-ink-400" />
              Approval usually takes a few hours during the day.
            </p>
            <p className="flex items-start gap-2.5 text-sm text-ink-500">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink-400" />
              No card details are ever collected, and nothing renews
              automatically.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10 text-center">
        <ButtonLink href="/faq" variant="white" size="lg" className="border border-ink-200">
          Read payment FAQs
        </ButtonLink>
      </div>
    </Container>
  );
}
