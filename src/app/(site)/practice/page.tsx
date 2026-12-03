import Link from "next/link";
import { ArrowLeft, Dumbbell } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getAccessState } from "@/lib/access";
import { getSubjectOptions } from "@/lib/syllabus";
import { getPerformance } from "@/lib/performance";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { PracticeStarter } from "@/components/study/PracticeStarter";

export const metadata = { title: "Practice" };
export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const user = await requireUser("/practice");

  const [access, subjects, performance] = await Promise.all([
    getAccessState(user.id),
    getSubjectOptions(),
    getPerformance(user.id),
  ]);

  const unlocked = access.hasAccess || user.role === "ADMIN";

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
        <p className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] text-emerald-800">
          <Dumbbell className="size-3.5" />
          Practice
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
          Drill one subject, without the clock
        </h1>
        <p className="mt-2 text-ink-500">
          Questions are drawn at random from every published series, so the
          same subject gives you a different set each time.
        </p>
      </header>

      {/* The weakest subject, named, because the point is to send them there. */}
      {unlocked && performance.weakest && (
        <p className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm leading-relaxed text-ink-700">
          Your weakest subject so far is{" "}
          <strong className="font-bold text-ink-900">
            {performance.weakest.subject}
          </strong>{" "}
          at {performance.weakest.accuracy}% accuracy. That is the one worth
          drilling today.
        </p>
      )}

      <div className="mt-8">
        {unlocked ? (
          <PracticeStarter subjects={subjects} />
        ) : (
          <div className="rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-soft">
            <h2 className="font-display text-xl font-extrabold text-ink-900">
              Practice is part of a subscription
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
              Free tests stay free. Unlimited practice across every subject
              comes with a plan.
            </p>
            <ButtonLink href="/pricing" size="lg" className="mt-7">
              See the plans
            </ButtonLink>
          </div>
        )}
      </div>
    </Container>
  );
}
