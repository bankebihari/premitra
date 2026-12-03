"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Divider, Field, GoogleButton } from "./Field";
import { Button } from "@/components/ui/Button";

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";
  // A shared link arrives as /register?ref=ABC123, so the box is prefilled and
  // the student never has to copy the code across by hand.
  const referralFromLink = params.get("ref") ?? "";

  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFields({});
    setPending(true);

    const data = new FormData(event.currentTarget);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      password: String(data.get("password") ?? ""),
      referralCode: String(data.get("referralCode") ?? ""),
    };

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Could not create the account.");
      setFields(body.fields ?? {});
      setPending(false);
      return;
    }

    // Registration succeeded — sign them straight in rather than making them
    // type the same password again.
    const result = await signIn("credentials", {
      email: payload.email,
      password: payload.password,
      redirect: false,
    });

    if (!result || result.error) {
      router.push("/login");
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <>
      {googleEnabled && (
        <>
          <GoogleButton
            label="Sign up with Google"
            onClick={() => signIn("google", { callbackUrl })}
          />
          <Divider />
        </>
      )}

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
          label="Full name"
          name="name"
          placeholder="Your name"
          autoComplete="name"
          error={fields.name}
        />
        <Field
          label="Email address"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={fields.email}
        />
        <Field
          label="Mobile number"
          name="phone"
          type="tel"
          placeholder="10-digit number"
          autoComplete="tel"
          required={false}
          hint="Optional. Helps us match your WhatsApp payment to your account."
          error={fields.phone}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          hint="Use 8 or more characters."
          error={fields.password}
        />

        <Field
          label="Referral code"
          name="referralCode"
          required={false}
          placeholder="Optional"
          defaultValue={referralFromLink}
          hint="If a friend gave you a code, put it here."
          error={fields.referralCode}
        />

        <label className="flex items-start gap-2.5 pt-1 text-sm text-ink-600">
          <input
            type="checkbox"
            name="terms"
            required
            className="mt-0.5 size-4 shrink-0 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="font-semibold text-brand-700 underline underline-offset-4">
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/refund-policy"
              className="font-semibold text-brand-700 underline underline-offset-4"
            >
              Refund Policy
            </Link>
            .
          </span>
        </label>

        <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          {pending ? "Creating account…" : "Create free account"}
        </Button>
      </form>
    </>
  );
}
