"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Sign in with a mobile number and a one-time code.
 *
 * Two steps in one component: the number, then the code. Keeping them together
 * means the number does not have to be carried between pages, and a wrong
 * number is corrected with one tap instead of starting again.
 */
export function PhoneLogin({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";

  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function requestCode() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.error ?? "Could not send a code.");
        return;
      }

      setStage("code");
      setNote(`Code sent. It expires in ${body.expiresInMinutes ?? 5} minutes.`);
    } catch {
      setError("Could not send a code. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  async function verify() {
    setPending(true);
    setError(null);
    try {
      const result = await signIn("phone-otp", { phone, code, redirect: false });

      if (!result || result.error) {
        setError("That code is wrong or has expired.");
        setPending(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Could not sign you in. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      {stage === "phone" ? (
        <>
          <div>
            <label htmlFor="phone" className="block text-sm font-semibold text-ink-800">
              Mobile number
            </label>
            <div className="mt-1.5 flex">
              <span className="grid h-12 w-14 shrink-0 place-items-center rounded-l-xl border border-r-0 border-ink-200 bg-ink-50 text-sm font-semibold text-ink-500">
                +91
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="h-12 min-w-0 flex-1 rounded-r-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
            </div>
            <p className="mt-1.5 text-xs text-ink-400">
              The number on your account. Mobile sign-in does not create a new
              account.
            </p>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={requestCode}
            disabled={pending || phone.replace(/\D/g, "").length < 10}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {pending ? "Sending…" : "Send me a code"}
          </Button>
        </>
      ) : (
        <>
          {note && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
              {note}
            </p>
          )}

          <div>
            <label htmlFor="code" className="block text-sm font-semibold text-ink-800">
              Six-digit code
            </label>
            <input
              id="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-center font-display text-xl font-extrabold tracking-[0.3em] text-ink-900 placeholder:tracking-[0.3em] placeholder:text-ink-200 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={verify}
            disabled={pending || code.length !== 6}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {pending ? "Checking…" : "Log in"}
          </Button>

          <button
            type="button"
            onClick={() => {
              setStage("phone");
              setCode("");
              setNote(null);
              setError(null);
            }}
            className="w-full text-center text-sm font-semibold text-ink-500 hover:text-ink-800"
          >
            Use a different number
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onBack}
        className="inline-flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-800"
      >
        <ArrowLeft className="size-3.5" />
        Back to email and password
      </button>
    </div>
  );
}
