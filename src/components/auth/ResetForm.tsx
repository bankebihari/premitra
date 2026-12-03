"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { Field } from "./Field";
import { Button } from "@/components/ui/Button";

export function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";

  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  // A link that arrived without its parts is broken; say so rather than
  // showing a form that cannot possibly work.
  if (!token || !email) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <p className="font-display text-lg font-bold text-ink-900">
          That link is incomplete
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">
          Open it straight from the email, or{" "}
          <Link
            href="/forgot-password"
            className="font-semibold underline underline-offset-4"
          >
            ask for a new one
          </Link>
          .
        </p>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFields({});
    setPending(true);

    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    if (password !== confirm) {
      setFields({ confirm: "Both passwords must match." });
      setPending(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.error ?? "Could not reset your password.");
        setFields(body.fields ?? {});
        setPending(false);
        return;
      }

      router.push("/login?reset=1");
    } catch {
      setError("Could not reset your password. Check your connection.");
      setPending(false);
    }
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
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={fields.password}
      />

      <Field
        label="Type it again"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={fields.confirm}
      />

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Saving…" : "Set my new password"}
      </Button>
    </form>
  );
}
