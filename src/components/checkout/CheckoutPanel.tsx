"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Loader2,
  MessageCircle,
  ShieldCheck,
  TicketPercent,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CopyField } from "@/components/checkout/CopyField";

export type AppliedCoupon = {
  code: string;
  description: string;
  discountAmount: number;
  finalAmount: number;
};

type PlanSummary = {
  id: string;
  name: string;
  price: number;
  mrp: number;
  durationLabel: string;
  features: string[];
  popular: boolean;
};

type PaymentSettings = {
  brandName: string;
  whatsappNumber: string;
  upiId: string;
  upiName: string;
};

type Payer = {
  id: string;
  name: string;
  email: string;
};

/*
  The coupon used to live inside the step 2 form, below the UPI details. That
  put it after the moment it matters: a student read "Pay ₹49 by UPI", paid
  ₹49, and only then found the box that would have made it ₹39. The discount
  has to be settled before the amount is shown, so the coupon state lives here
  and both steps read the same payable figure — the heading, the copyable
  amount, the WhatsApp message and the submit button.
*/
export function CheckoutPanel({
  plan,
  settings,
  payer,
}: {
  plan: PlanSummary;
  settings: PaymentSettings;
  payer: Payer;
}) {
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const payable = coupon ? coupon.finalAmount : plan.price;

  async function checkCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setChecking(true);
    setCouponError(null);

    const res = await fetch("/api/checkout/coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, planSlug: plan.id }),
    });
    const body = await res.json().catch(() => ({}));
    setChecking(false);

    if (!res.ok) {
      setCoupon(null);
      setCouponError(body.error ?? "That code is not valid.");
      return;
    }
    setCoupon(body);
  }

  function removeCoupon() {
    setCoupon(null);
    setCouponInput("");
    setCouponError(null);
  }

  // Built here rather than on the server so the amount follows the coupon.
  const whatsappHref =
    `https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}?text=` +
    encodeURIComponent(
      `Hi ${settings.brandName}, I want to subscribe.\n\n` +
        `Plan: ${plan.name} (₹${payable} for ${plan.durationLabel})\n` +
        (coupon ? `Coupon: ${coupon.code} (₹${plan.price} − ₹${coupon.discountAmount})\n` : "") +
        `Name: ${payer.name}\n` +
        `Email: ${payer.email}\n` +
        `User ID: ${payer.id}\n\n` +
        `Please send me the UPI details.`,
    );

  return (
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

          <div className="mt-5 flex flex-wrap items-baseline gap-2 border-t border-ink-200 pt-5">
            <span className="font-display text-4xl font-extrabold tracking-tight text-ink-900">
              ₹{payable}
            </span>
            {coupon ? (
              <span className="text-base text-ink-400 line-through">₹{plan.price}</span>
            ) : (
              plan.mrp > plan.price && (
                <span className="text-base text-ink-400 line-through">₹{plan.mrp}</span>
              )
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
              Pay ₹{payable} by UPI
            </h2>
          </div>

          {/* Coupon — settled before the amount is shown, never after. */}
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-white p-4">
            {coupon ? (
              <div className="flex items-start gap-3">
                <TicketPercent className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink-900">
                    <code className="font-mono">{coupon.code}</code> applied — you save ₹
                    {coupon.discountAmount}
                  </p>
                  {coupon.description && (
                    <p className="mt-0.5 text-xs text-ink-500">{coupon.description}</p>
                  )}
                  <p className="mt-2 text-sm text-ink-700">
                    Pay <strong className="font-bold">₹{coupon.finalAmount}</strong>{" "}
                    <span className="text-ink-400 line-through">₹{plan.price}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-700"
                  aria-label="Remove coupon"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <>
                <label htmlFor="couponInput" className="block text-sm font-semibold text-ink-800">
                  Have a coupon code? Apply it before you pay.
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="couponInput"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-ink-200 bg-white px-4 font-mono text-sm uppercase text-ink-900 placeholder:font-sans placeholder:normal-case placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                  />
                  <button
                    type="button"
                    onClick={checkCoupon}
                    disabled={checking || !couponInput.trim()}
                    className="h-11 shrink-0 rounded-xl bg-ink-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-800 disabled:opacity-50"
                  >
                    {checking ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
                  </button>
                </div>
                {couponError && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{couponError}</p>
                )}
              </>
            )}
          </div>

          {settings.upiId ? (
            <div className="mt-5 space-y-4">
              <CopyField label="UPI ID" value={settings.upiId} />
              {settings.upiName && (
                <p className="text-sm text-ink-600">
                  Payee name: <strong className="font-semibold">{settings.upiName}</strong>
                </p>
              )}
              <CopyField label="Amount" value={String(payable)} />
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-relaxed text-ink-600">
              Message us on WhatsApp and we will send you the UPI ID right away.
              Use the button below — your plan and amount are already filled
              into the message.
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
            Opens WhatsApp with your name, plan and user ID already written, so
            we can match your payment to your account.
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
            payable={payable}
            coupon={coupon}
            /*
              A code typed but never applied must not be dropped in silence —
              the student would pay full price believing it had counted.
            */
            unappliedCoupon={!coupon && couponInput.trim().length > 0}
            onUnappliedCoupon={() =>
              setCouponError("Tap Apply to check this code, or clear the box first.")
            }
            defaultPayerName={payer.name}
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
  );
}
