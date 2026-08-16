"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Check, Loader2, Pencil, Plus, Tag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Banner, Select, TextInput, Toggle } from "./FormControls";

type Coupon = {
  id: string;
  code: string;
  description: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  maxRedemptions: number;
  redemptions: number;
  minAmount: number;
  validFrom: string | null;
  validUntil: string | null;
  isActive: boolean;
};

const blank: Omit<Coupon, "id" | "redemptions"> = {
  code: "",
  description: "",
  discountType: "PERCENT",
  discountValue: 20,
  maxRedemptions: 0,
  minAmount: 0,
  validFrom: null,
  validUntil: null,
  isActive: true,
};

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Date input needs yyyy-mm-dd; the API stores full ISO timestamps. */
function toDateInput(value: string | null) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

export function CouponsManager() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<
    (Omit<Coupon, "id" | "redemptions"> & { id?: string }) | null
  >(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons");
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not load coupons.");
      setCoupons(body.coupons);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load coupons.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(c: Coupon) {
    await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    load();
  }

  async function remove(c: Coupon) {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error ?? "Could not delete.");
      return;
    }
    if (body.deactivatedInstead) setNotice(body.message);
    load();
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* visible on screen anyway */
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Offer coupons
          </h1>
          <p className="mt-2 text-ink-500">
            Run a discount campaign. Students type the code at checkout and the
            amount drops before they pay you.
          </p>
        </div>
        <Button size="lg" onClick={() => setEditing({ ...blank })}>
          <Plus className="size-4" />
          New coupon
        </Button>
      </header>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {notice && <div className="mt-6"><Banner tone="success">{notice}</Banner></div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-white py-20 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading coupons…
          </div>
        ) : coupons.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink-300 bg-white py-16 text-center">
            <Tag className="mx-auto size-8 text-ink-300" />
            <p className="mt-3 font-semibold text-ink-700">No coupons yet</p>
            <p className="mt-1 text-sm text-ink-500">
              Create one to run a launch offer or a festival discount.
            </p>
          </div>
        ) : (
          coupons.map((c) => {
            const usedUp = c.maxRedemptions > 0 && c.redemptions >= c.maxRedemptions;
            const expired = c.validUntil ? new Date(c.validUntil) < new Date() : false;

            return (
              <article
                key={c.id}
                className="rounded-2xl border border-ink-200 bg-white p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-48 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded-lg bg-ink-900 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-white">
                        {c.code}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyCode(c.code)}
                        className="grid size-7 place-items-center rounded-lg text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                        aria-label={`Copy ${c.code}`}
                      >
                        {copied === c.code ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                      {!c.isActive && <Badge tone="neutral">Off</Badge>}
                      {expired && <Badge tone="danger">Expired</Badge>}
                      {usedUp && <Badge tone="danger">Fully used</Badge>}
                    </div>
                    {c.description && (
                      <p className="mt-2 text-sm text-ink-500">{c.description}</p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="font-display text-xl font-extrabold text-brand-700">
                      {c.discountType === "PERCENT"
                        ? `${c.discountValue}% off`
                        : `₹${c.discountValue} off`}
                    </p>
                    <p className="text-sm text-ink-500">
                      Used {c.redemptions}
                      {c.maxRedemptions > 0 ? ` / ${c.maxRedemptions}` : " times"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-ink-200 pt-4 text-xs text-ink-500">
                  {c.minAmount > 0 && <span>Minimum order ₹{c.minAmount}</span>}
                  {c.validFrom && <span>From {dateFormat.format(new Date(c.validFrom))}</span>}
                  {c.validUntil && <span>Until {dateFormat.format(new Date(c.validUntil))}</span>}

                  <div className="ml-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className="rounded-lg border border-ink-200 px-3 py-1.5 font-semibold text-ink-600 hover:bg-ink-50"
                    >
                      {c.isActive ? "Switch off" : "Switch on"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          id: c.id,
                          code: c.code,
                          description: c.description,
                          discountType: c.discountType,
                          discountValue: c.discountValue,
                          maxRedemptions: c.maxRedemptions,
                          minAmount: c.minAmount,
                          validFrom: c.validFrom,
                          validUntil: c.validUntil,
                          isActive: c.isActive,
                        })
                      }
                      className="grid size-8 place-items-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                      aria-label={`Edit ${c.code}`}
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c)}
                      className="grid size-8 place-items-center rounded-lg border border-ink-200 text-ink-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${c.code}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {editing && (
        <CouponDialog
          coupon={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function CouponDialog({
  coupon,
  onClose,
  onSaved,
}: {
  coupon: Omit<Coupon, "id" | "redemptions"> & { id?: string };
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(coupon);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});

    const { id, ...payload } = form;
    const res = await fetch(id ? `/api/admin/coupons/${id}` : "/api/admin/coupons", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(body.error ?? "Could not save.");
      setFields(body.fields ?? {});
      return;
    }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <form
        onSubmit={onSubmit}
        className="my-auto w-full max-w-xl rounded-3xl border border-ink-200 bg-white shadow-lift"
      >
        <div className="flex items-center justify-between border-b border-ink-200 px-6 py-5">
          <h2 className="font-display text-lg font-extrabold text-ink-900">
            {form.id ? `Edit ${form.code}` : "New coupon"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-xl text-ink-400 hover:bg-ink-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-6">
          {error && <Banner tone="error">{error}</Banner>}

          <TextInput
            label="Coupon code"
            name="code"
            value={form.code}
            onChange={(e) => set("code", e.target.value.toUpperCase())}
            error={fields.code}
            placeholder="LAUNCH50"
            className="font-mono"
            hint="Students type this at checkout. Not case-sensitive."
          />

          <TextInput
            label="Description"
            name="description"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            error={fields.description}
            placeholder="Launch week offer"
            hint="For your reference. Shown to the student when the code applies."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Discount type"
              name="discountType"
              value={form.discountType}
              onChange={(e) => set("discountType", e.target.value as "PERCENT" | "FLAT")}
              options={[
                { value: "PERCENT", label: "Percentage off" },
                { value: "FLAT", label: "Flat rupees off" },
              ]}
            />
            <TextInput
              label="Discount value"
              name="discountValue"
              type="number"
              min={1}
              max={form.discountType === "PERCENT" ? 100 : undefined}
              prefix={form.discountType === "PERCENT" ? "%" : "₹"}
              value={form.discountValue}
              onChange={(e) => set("discountValue", Number(e.target.value))}
              error={fields.discountValue}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Usage limit"
              name="maxRedemptions"
              type="number"
              min={0}
              value={form.maxRedemptions}
              onChange={(e) => set("maxRedemptions", Number(e.target.value))}
              error={fields.maxRedemptions}
              hint="0 = unlimited"
            />
            <TextInput
              label="Minimum order"
              name="minAmount"
              type="number"
              min={0}
              prefix="₹"
              value={form.minAmount}
              onChange={(e) => set("minAmount", Number(e.target.value))}
              error={fields.minAmount}
              hint="0 = no minimum"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Valid from"
              name="validFrom"
              type="date"
              value={toDateInput(form.validFrom)}
              onChange={(e) => set("validFrom", e.target.value || null)}
              error={fields.validFrom}
              hint="Leave blank to start now"
            />
            <TextInput
              label="Valid until"
              name="validUntil"
              type="date"
              value={toDateInput(form.validUntil)}
              onChange={(e) => set("validUntil", e.target.value || null)}
              error={fields.validUntil}
              hint="Leave blank for no expiry"
            />
          </div>

          <Toggle
            label="Active"
            description="Students can use this code right now"
            checked={form.isActive}
            onChange={(v) => set("isActive", v)}
          />
        </div>

        <div className="flex gap-3 border-t border-ink-200 px-6 py-5">
          <Button
            type="button"
            variant="white"
            size="lg"
            className="flex-1 border border-ink-200"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" className="flex-1" disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? "Saving…" : "Save coupon"}
          </Button>
        </div>
      </form>
    </div>
  );
}
