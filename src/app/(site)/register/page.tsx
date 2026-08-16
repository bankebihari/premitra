import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { googleEnabled } from "@/auth";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free account and start with three free tests.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your free account"
      subtitle="Three complete tests are free. No card, nothing to cancel."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-700 underline underline-offset-4"
          >
            Log in
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-96" />}>
        <RegisterForm googleEnabled={googleEnabled} />
      </Suspense>
    </AuthShell>
  );
}
