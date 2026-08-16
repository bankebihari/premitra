"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Banner, ListInput, TextInput, Toggle } from "./FormControls";

type Plan = {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  durationDays: number;
  tagline: string;
  features: string[];
  popular: boolean;
  allAccess: boolean;
  isActive: boolean;
  order: number;
};

const blank: Omit<Plan, "id"> = {
  name: "",
  slug: "",
  price: 49,
  mrp: 0,
  durationDays: 180,
  tagline: "",
  features: [],
  popular: false,
  allAccess: true,
  isActive: true,
  order: 0,
};

export function PlansManager() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<(Omit<Plan, "id"> & { id?: string }) | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/plans");
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not load plans.");
      setPlans(body.plans);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load plans.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(plan: Plan) {
    if (!window.confirm(`Delete the "${plan.name}" plan?`)) return;
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/plans/${plan.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error ?? "Could not delete.");
      return;
    }
    if (body.deactivatedInstead) setNotice(body.message);
    load();
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Plans
          </h1>
          <p className="mt-2 text-ink-500">
            Prices here are what students actually pay. Changes show on the site
            within a few minutes.
          </p>
        </div>
        <Button size="lg" onClick={() => setEditing({ ...blank })}>
          <Plus className="size-4" />
          New plan
        </Button>
      </header>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {notice && <div className="mt-6"><Banner tone="success">{notice}</Banner></div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-white py-20 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading plans…
          </div>
        ) : plans.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink-300 bg-white py-16 text-center">
            <p className="font-semibold text-ink-700">No plans yet</p>
            <p className="mt-1 text-sm text-ink-500">
              Create one and it appears on the pricing page immediately.
            </p>
          </div>
        ) : (
          plans.map((plan) => (
            <article
              key={plan.id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-ink-200 bg-white p-5 shadow-soft"
            >
              <div className="min-w-48 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-ink-900">
                    {plan.name}
                  </h2>
                  {plan.popular && <Badge tone="brand">Popular</Badge>}
                  {plan.allAccess && <Badge tone="neutral">All access</Badge>}
                  {!plan.isActive && <Badge tone="danger">Hidden</Badge>}
                </div>
                <p className="mt-1 text-sm text-ink-500">
                  <code className="font-mono">/{plan.slug}</code> ·{" "}
                  {plan.durationDays} days · {plan.features.length} features
                </p>
              </div>

              <div className="text-right">
                <p className="font-display text-xl font-extrabold text-ink-900">
                  ₹{plan.price}
                </p>
                {plan.mrp > plan.price && (
                  <p className="text-sm text-ink-400 line-through">₹{plan.mrp}</p>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ ...plan })}
                  className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                  aria-label={`Edit ${plan.name}`}
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(plan)}
                  className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Delete ${plan.name}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {editing && (
        <PlanDialog
          plan={editing}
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

function PlanDialog({
  plan,
  onClose,
  onSaved,
}: {
  plan: Omit<Plan, "id"> & { id?: string };
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(plan);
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
    const res = await fetch(id ? `/api/admin/plans/${id}` : "/api/admin/plans", {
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
            {form.id ? `Edit ${form.name}` : "New plan"}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Plan name"
              name="name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              error={fields.name}
              placeholder="Full Access"
            />
            <TextInput
              label="URL slug"
              name="slug"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              error={fields.slug}
              placeholder="full-access"
              hint="Used in the checkout link."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <TextInput
              label="Price"
              name="price"
              type="number"
              min={0}
              prefix="₹"
              value={form.price}
              onChange={(e) => set("price", Number(e.target.value))}
              error={fields.price}
            />
            <TextInput
              label="MRP"
              name="mrp"
              type="number"
              min={0}
              prefix="₹"
              value={form.mrp}
              onChange={(e) => set("mrp", Number(e.target.value))}
              error={fields.mrp}
              hint="0 = no strike-through"
            />
            <TextInput
              label="Duration"
              name="durationDays"
              type="number"
              min={1}
              value={form.durationDays}
              onChange={(e) => set("durationDays", Number(e.target.value))}
              error={fields.durationDays}
              hint="in days"
            />
          </div>

          <TextInput
            label="Tagline"
            name="tagline"
            value={form.tagline}
            onChange={(e) => set("tagline", e.target.value)}
            error={fields.tagline}
            placeholder="Everything unlocked, one payment"
          />

          <ListInput
            label="Features"
            value={form.features}
            onChange={(v) => set("features", v)}
            hint="One per line. These are the ticks on the pricing card."
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Toggle
              label="Active"
              description="Show on the site"
              checked={form.isActive}
              onChange={(v) => set("isActive", v)}
            />
            <Toggle
              label="Popular"
              description="Highlight this card"
              checked={form.popular}
              onChange={(v) => set("popular", v)}
            />
            <Toggle
              label="All access"
              description="Unlocks every series"
              checked={form.allAccess}
              onChange={(v) => set("allAccess", v)}
            />
          </div>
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
            {saving ? "Saving…" : "Save plan"}
          </Button>
        </div>
      </form>
    </div>
  );
}
