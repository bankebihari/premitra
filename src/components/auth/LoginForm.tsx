"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { Divider, Field, GoogleButton } from "./Field";
import { Button } from "@/components/ui/Button";

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";

  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const data = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
      redirect: false,
    });

    if (!result || result.error) {
      /*
        Auth.js reports a rejected credential as "CredentialsSignin". Anything
        else means authorize() threw — almost always the database being
        unreachable. Reporting that as a wrong password would send the user
        off resetting a password that was never the problem.
      */
      setError(
        result?.error === "CredentialsSignin"
          ? "Email or password is incorrect."
          : "We could not reach the server. Please try again in a moment.",
      );
      setPending(false);
      return;
    }

    // Middleware bounces admins from /dashboard to /admin, so one target works
    // for both roles.
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <>
      {googleEnabled && (
        <>
          <GoogleButton
            label="Continue with Google"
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
          label="Email address"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
        />
        <Field
          label="Password"
          name="password"
          type="password"
          placeholder="Your password"
          autoComplete="current-password"
        />

        <div className="flex items-center justify-end pt-1">
          <Link href="/contact" className="text-sm font-semibold text-brand-700 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </>
  );
}
