import Link from "next/link";
import { ArrowLeft, Gift, Users } from "lucide-react";
import { requireUser } from "@/lib/session";
import { countReferrals, getOrCreateReferralCode } from "@/lib/referrals";
import { siteUrl } from "@/lib/tokens";
import { Container } from "@/components/ui/Container";
import { CopyField } from "@/components/checkout/CopyField";

export const metadata = { title: "Refer a friend" };
export const dynamic = "force-dynamic";

export default async function ReferPage() {
  const user = await requireUser("/refer");

  const [code, joined] = await Promise.all([
    getOrCreateReferralCode(user.id),
    countReferrals(user.id),
  ]);

  return (
    <Container className="max-w-2xl py-12 sm:py-16">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 underline underline-offset-4 hover:text-ink-700"
      >
        <ArrowLeft className="size-3.5" />
        Dashboard
      </Link>

      <header className="mt-5">
        <p className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] text-brand-800">
          <Gift className="size-3.5" />
          Refer a friend
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
          Studying with someone? Send them your code
        </h1>
        <p className="mt-2 text-ink-500">
          They put it in when they sign up. We see who came from you, and you
          both get looked after when you subscribe — message us on WhatsApp to
          claim it.
        </p>
      </header>

      {code ? (
        <div className="mt-8 space-y-5 rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
          <CopyField label="Your code" value={code} />
          <CopyField label="Your link" value={siteUrl(`/register?ref=${code}`)} />
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border border-ink-200 bg-ink-50 p-6 text-sm text-ink-600">
          We could not create a code for you just now. Refresh the page and it
          should appear.
        </p>
      )}

      <div className="mt-6 flex items-center gap-4 rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <Users className="size-6" />
        </span>
        <div>
          <p className="font-display text-2xl font-extrabold tabular-nums text-ink-900">
            {joined}
          </p>
          <p className="text-sm text-ink-500">
            {joined === 1 ? "person has" : "people have"} signed up with your
            code
          </p>
        </div>
      </div>
    </Container>
  );
}
