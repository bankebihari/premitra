"use client";

import { useEffect, useState } from "react";
import { AlertCircle, BadgeCheck, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Plan = {
  id: string;
  name: string;
  durationDays: number;
  price: number;
  allAccess: boolean;
};

export type GrantTarget = {
  id: string;
  name: string;
  email: string;
  access: { planName: string; expiresAt: string } | null;
};

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Opens access for one student without a payment going through.
 *
 * Deliberately not a one-click button on the row: the length of the grant and
 * which plan it is are decisions, and an accidental click should not hand
 * somebody a year of a plan nobody meant to give them.
 */
export function GrantAccessDialog({
  target,
  onClose,
  onGranted,
}: {
  target: GrantTarget | null;
  onClose: () => void;
  onGranted: () => void;
}) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [planId, setPlanId] = useState("");
  const [days, setDays] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ planName: string; expiresAt: string; extended: boolean } | null>(
    null,
  );

  useEffect(() => {
    if (!target) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [target, onClose]);

  /*
    Plans are fetched when the dialog opens rather than with the user list:
    most visits to the Users page never grant anything.

    Nothing is reset here, because the parent gives this component a key of
    the student's id — opening it for a second student mounts it afresh, so
    there is no previous student's half-filled form to clear.
  */
  useEffect(() => {
    if (!target) return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/plans");
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(body.error ?? "Could not load the plans.");
          return;
        }
        const list: Plan[] = body.plans ?? [];
        setPlans(list);
        setPlanId(list[0]?.id ?? "");
      } catch {
        if (!cancelled) setError("Could not load the plans.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [target]);

  async function grant() {
    if (!target || !planId) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: target.id,
          planId,
          ...(days ? { days: Number(days) } : {}),
          ...(note ? { note } : {}),
        }),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.error ?? "Could not give access.");
        return;
      }

      setDone({
        planName: body.subscription.planName,
        expiresAt: body.subscription.expiresAt,
        extended: body.subscription.extended,
      });
      onGranted();
    } catch {
      setError("Could not give access. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  if (!target) return null;

  const plan = plans.find((p) => p.id === planId);
  const length = days ? Number(days) : (plan?.durationDays ?? 0);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <div className="my-auto w-full max-w-lg rounded-3xl border border-ink-200 bg-white shadow-lift">
        <div className="flex items-start justify-between gap-4 border-b border-ink-200 px-6 py-5">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold text-ink-900">
              {done ? "Access is open" : "Give access"}
            </h2>
            <p className="mt-0.5 truncate text-sm text-ink-500">
              {target.name} · {target.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-xl text-ink-400 hover:bg-ink-100 hover:text-ink-700"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-6 py-6">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
              <p className="text-sm text-rose-700">{error}</p>
            </div>
          )}

          {done ? (
            <div className="text-center">
              <BadgeCheck className="mx-auto size-8 text-emerald-600" />
              <p className="mt-3 text-[15px] leading-relaxed text-ink-700">
                {done.extended ? "Extended to " : "Open until "}
                <span className="font-bold text-ink-900">
                  {formatDate(done.expiresAt)}
                </span>{" "}
                on {done.planName}. They have been emailed and will see it on
                their dashboard.
              </p>
              <Button size="lg" className="mt-6 w-full" onClick={onClose}>
                Done
              </Button>
            </div>
          ) : loading ? (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-ink-400">
              <Loader2 className="size-4 animate-spin" />
              Loading plans
            </p>
          ) : plans.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-500">
              There are no plans to grant yet. Create one under Plans first.
            </p>
          ) : (
            <>
              {target.access && (
                <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
                  {target.name} already has {target.access.planName} until{" "}
                  <span className="font-bold">
                    {formatDate(target.access.expiresAt)}
                  </span>
                  . Granting again adds to the end of that, it does not replace
                  it.
                </p>
              )}

              <label
                htmlFor="grant-plan"
                className="block text-sm font-semibold text-ink-800"
              >
                Plan
              </label>
              <select
                id="grant-plan"
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.durationDays} days
                    {p.allAccess ? " · every series" : ""}
                  </option>
                ))}
              </select>

              <label
                htmlFor="grant-days"
                className="mt-5 block text-sm font-semibold text-ink-800"
              >
                How many days?
              </label>
              <input
                id="grant-days"
                type="number"
                min={1}
                max={3650}
                value={days}
                onChange={(e) => setDays(e.target.value)}
                placeholder={String(plan?.durationDays ?? "")}
                className="mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
              <p className="mt-1.5 text-xs text-ink-400">
                Leave it blank for the plan&rsquo;s own length.
              </p>

              <label
                htmlFor="grant-note"
                className="mt-5 block text-sm font-semibold text-ink-800"
              >
                Why (optional)
              </label>
              <input
                id="grant-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                placeholder="Paid by UPI on the phone"
                className="mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
              <p className="mt-1.5 text-xs text-ink-400">
                Kept on the record, so next month you can still tell why this
                one was free.
              </p>

              <Button
                size="lg"
                className="mt-6 w-full"
                onClick={grant}
                disabled={pending || !planId}
              >
                {pending && <Loader2 className="size-4 animate-spin" />}
                {pending
                  ? "Opening access…"
                  : length > 0
                    ? `Give ${length} days of access`
                    : "Give access"}
              </Button>
              <p className="mt-3 text-center text-xs text-ink-400">
                No payment is recorded. The student is emailed straight away.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
