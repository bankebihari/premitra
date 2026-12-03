"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, FileCheck2, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/auth/Field";
import type { AppliedCoupon } from "@/components/checkout/CheckoutPanel";

/*
  The coupon is owned by CheckoutPanel, not by this form. It has to be settled
  in step 1, before the student is told what to pay, so this form only reports
  the result of that decision back to the server.
*/
export function CheckoutForm({
  planSlug,
  planPrice,
  payable,
  coupon,
  unappliedCoupon,
  onUnappliedCoupon,
  defaultPayerName,
}: {
  planSlug: string;
  planPrice: number;
  payable: number;
  coupon: AppliedCoupon | null;
  /** True when a code is sitting in the box that was never applied. */
  unappliedCoupon: boolean;
  onUnappliedCoupon: () => void;
  defaultPayerName: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFields({});

    /*
      Only an applied coupon is sent, so a code left sitting in the box would
      otherwise be dropped in silence and the student would be billed the full
      price believing their discount had counted. Stop here and say so.
    */
    if (unappliedCoupon) {
      onUnappliedCoupon();
      setError("Your coupon code has not been applied yet. Check it in step 1 first.");
      return;
    }

    setPending(true);

    const form = new FormData(event.currentTarget);
    form.set("planSlug", planSlug);
    // The server re-validates this and recomputes the amount itself.
    if (coupon) form.set("couponCode", coupon.code);

    const res = await fetch("/api/checkout/request", { method: "POST", body: form });
    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(body.error ?? "Could not submit your request.");
      setFields(body.fields ?? {});
      setPending(false);
      return;
    }

    router.push("/subscription?submitted=1");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      <Field
        label="Name on the payment"
        name="payerName"
        placeholder="Name shown in your UPI app"
        defaultValue={defaultPayerName}
        error={fields.payerName}
      />

      <Field
        label="UPI reference / UTR number"
        name="utr"
        placeholder="e.g. 412345678901"
        hint="Open your payment in GPay, PhonePe or Paytm — it is listed as UTR, UPI Ref or Transaction ID."
        error={fields.utr}
      />

      {/* Screenshot upload */}
      <div>
        <span className="block text-sm font-semibold text-ink-800">
          Payment screenshot{" "}
          <span className="font-normal text-ink-400">(recommended)</span>
        </span>

        {/*
          One input, always mounted, so the browser keeps ownership of the
          selected file. The card below is only a preview of its state.
        */}
        <input
          id="proof"
          ref={inputRef}
          type="file"
          name="proof"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />

        {file ? (
          <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <FileCheck2 className="size-5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-900">{file.name}</p>
              <p className="text-xs text-ink-500">{(file.size / 1024).toFixed(0)} KB</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (inputRef.current) inputRef.current.value = "";
                setFile(null);
              }}
              className="grid size-8 place-items-center rounded-lg text-ink-400 hover:bg-white hover:text-ink-700"
              aria-label="Remove file"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <label
            htmlFor="proof"
            className="mt-1.5 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-ink-300 bg-white px-4 py-7 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/40"
          >
            <Upload className="size-5 text-ink-400" />
            <span className="text-sm font-semibold text-ink-700">
              Tap to upload your payment screenshot
            </span>
            <span className="text-xs text-ink-400">JPG, PNG, WebP or PDF · up to 5 MB</span>
          </label>
        )}

        <p
          className={`mt-1.5 text-xs ${fields.proof ? "font-medium text-rose-600" : "text-ink-400"}`}
        >
          {fields.proof ??
            "Speeds up approval a lot. Only you and our admin can ever view it."}
        </p>
      </div>

      <div>
        <label htmlFor="note" className="block text-sm font-semibold text-ink-800">
          Anything we should know? <span className="font-normal text-ink-400">(optional)</span>
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={500}
          placeholder="For example: I paid from my brother's UPI account."
          className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-[15px] text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Submitting…" : `Submit for approval · ₹${payable}`}
      </Button>

      {coupon && (
        <p className="text-center text-xs font-medium text-emerald-700">
          {coupon.code} applied — ₹{payable} instead of ₹{planPrice}.
        </p>
      )}

      <p className="text-center text-xs text-ink-400">
        Submitting does not charge you. It tells us to check the payment you have
        already made.
      </p>
    </form>
  );
}
