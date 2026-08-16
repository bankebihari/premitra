"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  FileText,
  Inbox,
  Loader2,
  Receipt,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

type Row = {
  id: string;
  planName: string;
  amount: number;
  originalAmount: number;
  couponCode: string;
  discountAmount: number;
  payerName: string;
  utr: string;
  note: string;
  proofPath: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote: string;
  reviewedAt: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; phone: string | null } | null;
};

const TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
] as const;

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function RequestsManager() {
  const [tab, setTab] = useState<string>("PENDING");
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/requests?status=${tab}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not load requests.");
      setRows(body.requests);
      setCounts(body.counts ?? {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load requests.");
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function review(row: Row, action: "APPROVE" | "REJECT") {
    let adminNote = "";

    if (action === "REJECT") {
      const reason = window.prompt(
        `Why is ${row.payerName || row.user?.email}'s request being rejected?\nThe student sees this on their subscription page.`,
      );
      if (reason === null) return;
      adminNote = reason.trim();
    } else if (
      !window.confirm(
        `Approve ₹${row.amount} for ${row.user?.email}?\n\nThis unlocks ${row.planName} immediately.`,
      )
    ) {
      return;
    }

    setBusyId(row.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/requests/${row.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, adminNote }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Action failed.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Payment requests
        </h1>
        <p className="mt-2 text-ink-500">
          Check the UPI reference against your bank, then approve to unlock
          access instantly.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
              tab === t.value
                ? "border-brand-500 bg-brand-50 text-brand-700"
                : "border-ink-200 bg-white text-ink-600 hover:bg-ink-50"
            }`}
          >
            {t.label}
            {counts[t.value] > 0 && (
              <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[11px] font-bold text-white">
                {counts[t.value]}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
          <p className="text-sm font-semibold text-rose-800">{error}</p>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-white py-20 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading requests…
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-3xl border border-ink-200 bg-white py-20 text-center">
            <Inbox className="mx-auto size-8 text-ink-300" />
            <p className="mt-3 font-semibold text-ink-700">Nothing here</p>
            <p className="mt-1 text-sm text-ink-500">
              {tab === "PENDING"
                ? "No payments are waiting for approval."
                : "No requests with this status."}
            </p>
          </div>
        ) : (
          rows.map((row) => (
            <article
              key={row.id}
              className="rounded-3xl border border-ink-200 bg-white p-6 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-ink-900">
                      {row.user?.name ?? "Deleted user"}
                    </h2>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-500">
                    {row.user?.email}
                    {row.user?.phone ? ` · ${row.user.phone}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-extrabold text-ink-900">
                    ₹{row.amount}
                  </p>
                  <p className="text-sm text-ink-500">{row.planName}</p>
                  {row.couponCode && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      <code className="font-mono">{row.couponCode}</code> · ₹
                      {row.discountAmount} off ₹{row.originalAmount}
                    </p>
                  )}
                </div>
              </div>

              <dl className="mt-5 grid gap-4 border-t border-ink-200 pt-5 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                    Paid by
                  </dt>
                  <dd className="mt-1 font-semibold text-ink-900">
                    {row.payerName || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                    UPI ref / UTR
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold break-all text-ink-900">
                    {row.utr || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                    Submitted
                  </dt>
                  <dd className="mt-1 font-semibold text-ink-900">
                    {dateFormat.format(new Date(row.createdAt))}
                  </dd>
                </div>
              </dl>

              {row.note && (
                <p className="mt-4 rounded-xl bg-ink-50 p-4 text-sm text-ink-600">
                  <span className="font-semibold">Student note: </span>
                  {row.note}
                </p>
              )}

              {row.adminNote && row.status === "REJECTED" && (
                <p className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                  <span className="font-semibold">Rejection reason: </span>
                  {row.adminNote}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {row.proofPath ? (
                  <button
                    type="button"
                    onClick={() => setPreview(`/api/uploads/${row.proofPath}`)}
                    className="inline-flex items-center gap-2 rounded-xl border border-ink-200 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
                  >
                    <FileText className="size-4" />
                    View payment proof
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-xl bg-accent-100 px-4 py-2.5 text-sm font-semibold text-accent-600">
                    <Receipt className="size-4" />
                    No screenshot uploaded
                  </span>
                )}

                {row.status === "PENDING" && (
                  <div className="ml-auto flex gap-2">
                    {busyId === row.id ? (
                      <Loader2 className="size-5 animate-spin text-ink-400" />
                    ) : (
                      <>
                        <Button
                          variant="white"
                          size="md"
                          className="border border-rose-200 text-rose-700 hover:bg-rose-50"
                          onClick={() => review(row, "REJECT")}
                        >
                          <X className="size-4" />
                          Reject
                        </Button>
                        <Button
                          size="md"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => review(row, "APPROVE")}
                        >
                          <Check className="size-4" />
                          Approve
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      {/* Proof preview */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/70 p-4 backdrop-blur-sm"
          onClick={() => setPreview(null)}
          role="presentation"
        >
          <div
            className="max-h-full w-full max-w-2xl overflow-auto rounded-3xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
            role="presentation"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-base font-bold text-ink-900">
                Payment proof
              </p>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="grid size-9 place-items-center rounded-xl text-ink-400 hover:bg-ink-100"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            {preview.endsWith(".pdf") ? (
              <iframe src={preview} className="h-[70vh] w-full rounded-xl" title="Payment proof" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- authenticated API route, not an optimisable static asset
              <img src={preview} alt="Payment proof" className="w-full rounded-xl" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: Row["status"] }) {
  if (status === "APPROVED") return <Badge tone="success">Approved</Badge>;
  if (status === "REJECTED") return <Badge tone="danger">Rejected</Badge>;
  return <Badge tone="accent">Pending</Badge>;
}
