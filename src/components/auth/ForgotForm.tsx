"use client";

import { useState } from "react";
import { AlertCircle, Loader2, MailCheck } from "lucide-react";
import { Field } from "./Field";
import { Button } from "@/components/ui/Button";

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFields({});
    setPending(true);

    const data = new FormData(event.currentTarget);

    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(data.get("email") ?? "") }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.error ?? "Could not send the link.");
        setFields(body.fields ?? {});
        setPending(false);
        return;
      }

      setSent(true);
    } catch {
      setError("Could not send the link. Check your connection.");
      setPending(false);
    }
  }

  /*
    The same confirmation whether or not the address has an account. The page
    must not become a way of finding out who has signed up.
  */
  if (sent) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <MailCheck className="mx-auto size-7 text-emerald-600" />
        <p className="mt-3 font-display text-lg font-bold text-ink-900">
          Check your inbox
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">
          If that address has an account, a reset link is on its way. It works
          once and expires in an hour.
        </p>
      </div>
    );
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
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        error={fields.email}
      />

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Sending…" : "Send me a reset link"}
      </Button>
    </form>
  );
}
