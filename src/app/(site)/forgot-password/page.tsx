import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/ForgotForm";

export const metadata: Metadata = {
  title: "Forgot your password",
  description: "Get a link to set a new password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Tell us your email address and we will send you a link to set a new one."
      footer={
        <>
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-700 underline underline-offset-4"
          >
            Back to log in
          </Link>
        </>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
