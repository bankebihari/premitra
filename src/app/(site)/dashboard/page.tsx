import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BookmarkCheck,
  CircleCheckBig,
  Clock,
  Dumbbell,
  LineChart,
  Lock,
  Play,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { DailyQuizCard } from "@/components/study/DailyQuizCard";
import { DAILY_SIZE, getStreak, isDailyQuizReady } from "@/lib/daily";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { requireUser } from "@/lib/session";
import { getAccessState } from "@/lib/access";
import { getPublishedSeries } from "@/lib/series";
import { dbConnect } from "@/lib/mongodb";
import { Attempt } from "@/models/Attempt";
import { Test } from "@/models/Test";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const access = await getAccessState(user.id);

  /*
    Every published series, not a hardcoded one. The figures below are what a
    subscription actually unlocks, so they are counted from the tests that
    exist rather than written into the copy.
  */
  const seriesList = await getPublishedSeries();
  const totalTests = seriesList.reduce((n, s) => n + s.totalTests, 0);
  const freeCount = seriesList.reduce((n, s) => n + s.freeTests, 0);
  const paidTests = totalTests - freeCount;

  const isAdmin = user.role === "ADMIN";
  const unlockedAll = isAdmin || access.hasAccess;

  await dbConnect();
  const attempts = await Attempt.find({ userId: user.id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  // One lookup for the titles, rather than one query per row.
  const testTitles = new Map(
    (
      // Practice attempts carry no test, so their null ids are dropped first.
      await Test.find({
        _id: {
          $in: attempts.flatMap((a) => (a.testId ? [a.testId] : [])),
        },
      })
        .select("title")
        .lean()
    ).map((t) => [String(t._id), t.title]),
  );

  // Asked together: the card needs both before it can be drawn, and neither
  // depends on the other.
  const [streak, quizReady] = await Promise.all([
    getStreak(user.id),
    isDailyQuizReady(),
  ]);

  // Tests the viewer can open right now, flattened across every series.
  const openable = seriesList.flatMap((series) =>
    series.sections.flatMap((section) =>
      section.tests
        .filter((t) => (unlockedAll || t.free) && t.questions > 0)
        .map((t) => ({ ...t, seriesTitle: series.title })),
    ),
  );

  return (
    <Container className="py-12 sm:py-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Hello, {user.name?.split(" ")[0] ?? "there"}
          </h1>
          <p className="mt-2 text-ink-500">{user.email}</p>
        </div>
        {access.subscription ? (
          <Badge tone="success">
            Active · {access.subscription.daysLeft} days left
          </Badge>
        ) : access.pendingRequest ? (
          <Badge tone="accent">Approval pending</Badge>
        ) : (
          <Badge tone="neutral">No active subscription</Badge>
        )}
      </header>

      {/* The daily quiz comes first: a habit nobody scrolls to is no habit. */}
      <div className="mt-8">
        <DailyQuizCard
          current={streak.current}
          longest={streak.longest}
          doneToday={streak.doneToday}
          todayAttemptId={streak.todayAttemptId}
          size={DAILY_SIZE}
          ready={quizReady}
        />
      </div>

      {/* Quick ways in to the study tools. */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/practice", label: "Practice a subject", icon: Dumbbell },
          { href: "/saved", label: "Saved questions", icon: BookmarkCheck },
          { href: "/performance", label: "Your performance", icon: LineChart },
          { href: "/rank", label: "Your rank", icon: Trophy },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white px-5 py-4 text-sm font-semibold text-ink-800 shadow-soft transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <item.icon className="size-4 shrink-0 text-ink-400" />
            {item.label}
          </Link>
        ))}
      </div>

      {/* Subscription status */}
      <div className="mt-8 rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">
              Your subscription
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-500">
              {access.subscription
                ? `${access.subscription.planName} is active. All ${totalTests} test${totalTests === 1 ? "" : "s"} are unlocked until ${access.subscription.expiresAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`
                : access.pendingRequest
                  ? `We have your payment request for ${access.pendingRequest.planName}. Your tests unlock as soon as we verify it.`
                  : `You are on a free account. ${freeCount} test${freeCount === 1 ? "" : "s"} ${freeCount === 1 ? "is" : "are"} open to you now; the remaining ${paidTests} unlock once a plan is approved.`}
            </p>
          </div>
          {/* Someone who has already paid is not shown a link to pay again. */}
          {access.subscription || access.pendingRequest ? (
            <ButtonLink href="/subscription" size="lg">
              View subscription
              <ArrowRight className="size-4" />
            </ButtonLink>
          ) : (
            <ButtonLink href="/pricing" size="lg">
              See plans
              <ArrowRight className="size-4" />
            </ButtonLink>
          )}
        </div>
      </div>

      {/* Tests they can start */}
      <section className="mt-10">
        <h2 className="font-display text-lg font-bold text-ink-900">
          {unlockedAll ? "Your tests" : "Tests available to you"}
        </h2>

        {openable.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-ink-300 bg-white p-10 text-center">
            <p className="font-semibold text-ink-700">
              {totalTests === 0
                ? "No tests have been published yet"
                : "No tests are open to you yet"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
              {totalTests === 0
                ? "They will appear here as soon as a series goes live."
                : "Tests unlock once your subscription is approved."}
            </p>
            {totalTests > 0 && !access.subscription && !access.pendingRequest && (
              <ButtonLink href="/pricing" size="lg" className="mt-5">
                See plans
              </ButtonLink>
            )}
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-ink-200 overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft">
            {openable.map((test) => (
              <li key={test.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <BookOpen className="size-5 shrink-0 text-brand-600" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{test.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-500">
                    <Clock className="size-3.5" />
                    {test.questions} questions · {test.minutes} minutes
                  </p>
                </div>
                {test.free && <Badge tone="accent">Free</Badge>}
                <ButtonLink href={`/test/${test.id}`} size="sm">
                  <Play className="size-3.5" />
                  Start
                </ButtonLink>
              </li>
            ))}
          </ul>
        )}

        {!unlockedAll && paidTests > 0 && (
          <p className="mt-4 flex items-center gap-2 text-sm text-ink-500">
            <Lock className="size-4" />
            {paidTests} more test{paidTests === 1 ? "" : "s"} unlock with a subscription.
          </p>
        )}
        {unlockedAll && openable.length > 0 && (
          <p className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
            <CircleCheckBig className="size-4" />
            {isAdmin
              ? "Admin access — every published test is open to you."
              : "Every published test is unlocked on your plan."}
          </p>
        )}
      </section>

      {/* Attempt history */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink-900">Attempt history</h2>
          {attempts.some((a) => a.status === "SUBMITTED") && (
            <Link
              href="/performance"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800"
            >
              <LineChart className="size-4" />
              See your subject-wise report
            </Link>
          )}
        </div>

        {attempts.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-ink-300 bg-white p-10 text-center">
            <p className="font-semibold text-ink-700">No attempts yet</p>
            <p className="mt-1 text-sm text-ink-500">
              Your scores and subject-wise analysis will appear here once you take
              your first test.
            </p>
            <Link
              href="/series"
              className="mt-4 inline-block text-sm font-semibold text-brand-700 underline underline-offset-4"
            >
              Browse the series
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-ink-200 overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft">
            {attempts.map((attempt) => {
              const done = attempt.status === "SUBMITTED";
              /*
                A practice run and the daily quiz have no test to name, so they
                say what they were instead. Falling back to "Test" would label
                them as something they are not — and the copy above this list
                promises that practice stays out of the test record.
              */
              const label =
                testTitles.get(String(attempt.testId)) ??
                (attempt.mode === "DAILY"
                  ? "Daily quiz"
                  : attempt.mode === "PRACTICE"
                    ? `Practice set${attempt.subjectTag ? ` · ${attempt.subjectTag}` : ""}`
                    : "Test");
              return (
                <li
                  key={String(attempt._id)}
                  className="flex flex-wrap items-center gap-4 px-6 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-900">{label}</p>
                    <p className="mt-0.5 text-sm text-ink-500">
                      {done
                        ? `${attempt.score}/${attempt.totalMarks} · ${attempt.percentage}% · ${attempt.correctCount} correct, ${attempt.wrongCount} wrong`
                        : "In progress"}
                      {attempt.submittedAt &&
                        ` · ${attempt.submittedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
                    </p>
                  </div>

                  {done ? (
                    <ButtonLink
                      href={`/result/${String(attempt._id)}`}
                      size="sm"
                      variant="white"
                      className="border border-ink-200"
                    >
                      View result
                    </ButtonLink>
                  ) : (
                    <ButtonLink
                      href={
                        attempt.testId
                          ? `/test/${String(attempt.testId)}`
                          : `/practice/${String(attempt._id)}`
                      }
                      size="sm"
                    >
                      <RotateCcw className="size-3.5" />
                      Resume
                    </ButtonLink>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Container>
  );
}
