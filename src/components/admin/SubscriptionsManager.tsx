"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BadgeCheck, Gift, Loader2, Search, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";

type Row = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  planName: string;
  allAccess: boolean;
  startsAt: string;
  expiresAt: string;
  amountPaid: number;
  granted: boolean;
  note: string;
  active: boolean;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
};

const FILTERS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function daysLeft(expiresAt: string) {
  const ms = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

/**
 * Who has access, how they got it, and when it runs out.
 *
 * Payment requests answer "what is waiting for me"; this answers "who is on
 * the site right now", which is a different question and the one asked when a
 * student says their access has stopped working.
 */
export function SubscriptionsManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = new URL("/api/admin/subscriptions", window.location.origin);
      if (query) url.searchParams.set("q", query);
      if (status) url.searchParams.set("status", status);

      const res = await fetch(url);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not load subscriptions.");

      setRows(body.subscriptions);
      setTotal(body.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load subscriptions.");
    } finally {
      setLoading(false);
    }
  }, [query, status]);

  // Debounced so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  async function revoke(row: Row) {
    if (
      !window.confirm(
        `End ${row.userName}'s access now?\n\n${row.planName} still has ${daysLeft(row.expiresAt)} days left. They will be told, and the record stays on this page.`,
      )
    ) {
      return;
    }

    setBusyId(row.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/subscriptions/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not end it.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not end it.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Subscriptions
          </h1>
          <p className="mt-2 text-ink-500">
            {total} record{total === 1 ? "" : "s"}. Who has access, how they got
            it and when it ends.
          </p>
        </div>
        <ButtonLink
          href="/admin/users"
          size="lg"
          variant="white"
          className="border border-ink-200"
        >
          Give someone access
        </ButtonLink>
      </header>

      {/* Filters */}
      <div className="mt-8 flex flex-wrap gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email or phone"
            className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              aria-pressed={status === f.value}
              className={`h-11 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                status === f.value
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-ink-200 bg-white text-ink-600 hover:bg-ink-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      {/* List */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading subscriptions…
          </div>
        ) : rows.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-semibold text-ink-700">Nothing here</p>
            <p className="mt-1 text-sm text-ink-500">
              {query
                ? "Try a different search."
                : status === "ACTIVE"
                  ? "Nobody has access right now. Open it for someone from the Users page."
                  : "No records match that filter."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-200">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white ${
                    row.active ? "bg-emerald-600" : "bg-ink-300"
                  }`}
                >
                  {row.userName.charAt(0).toUpperCase()}
                </span>

                <div className="min-w-48 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink-900">{row.userName}</p>
                    {row.active ? (
                      <Badge tone="success">
                        <BadgeCheck className="size-3" />
                        Active
                      </Badge>
                    ) : row.status === "CANCELLED" ? (
                      <Badge tone="danger">Cancelled</Badge>
                    ) : (
                      <Badge tone="neutral">Expired</Badge>
                    )}
                    {row.granted && (
                      <Badge tone="accent">
                        <Gift className="size-3" />
                        Given
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-500">
                    {row.userEmail}
                  </p>
                  <p className="mt-1 text-xs text-ink-400">
                    {row.planName} · {formatDate(row.startsAt)} to{" "}
                    {formatDate(row.expiresAt)}
                    {row.active ? ` · ${daysLeft(row.expiresAt)} days left` : ""}
                    {row.granted ? "" : ` · ₹${row.amountPaid}`}
                    {row.note ? ` · ${row.note}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {busyId === row.id ? (
                    <Loader2 className="size-4 animate-spin text-ink-400" />
                  ) : (
                    row.active && (
                      <button
                        type="button"
                        onClick={() => revoke(row)}
                        title="End this access now"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ink-200 px-3 text-xs font-semibold text-ink-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <XCircle className="size-3.5" />
                        End now
                      </button>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
