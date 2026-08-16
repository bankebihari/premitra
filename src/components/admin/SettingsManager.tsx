"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Banner, TextInput } from "./FormControls";

type Settings = {
  brandName: string;
  whatsappNumber: string;
  upiId: string;
  upiName: string;
  supportEmail: string;
  phoneDisplay: string;
  addressLine: string;
};

const empty: Settings = {
  brandName: "",
  whatsappNumber: "",
  upiId: "",
  upiName: "",
  supportEmail: "",
  phoneDisplay: "",
  addressLine: "",
};

export function SettingsManager() {
  const [form, setForm] = useState<Settings>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/settings");
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Could not load settings.");
        setForm({ ...empty, ...body.settings });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load settings.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});
    setSaved(false);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Could not save.");
        setFields(body.fields ?? {});
        return;
      }
      setSaved(true);
    } catch {
      setError("Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-20 text-ink-500">
        <Loader2 className="size-5 animate-spin" />
        Loading settings…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Settings
        </h1>
        <p className="mt-2 text-ink-500">
          These values appear across the whole site. Changing them here updates
          every page — no code edit needed.
        </p>
      </header>

      <form onSubmit={onSubmit} className="mt-8 space-y-8">
        {error && <Banner tone="error">{error}</Banner>}
        {saved && <Banner tone="success">Saved. The site has been updated.</Banner>}

        <section className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
          <h2 className="font-display text-lg font-bold text-ink-900">Brand</h2>
          <div className="mt-5 space-y-4">
            <TextInput
              label="Brand name"
              name="brandName"
              value={form.brandName}
              onChange={(e) => set("brandName", e.target.value)}
              error={fields.brandName}
              hint="Shown in the logo, page titles and WhatsApp messages."
            />
          </div>
        </section>

        <section className="rounded-3xl border border-emerald-200 bg-emerald-50 p-7">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
            <MessageCircle className="size-5 text-emerald-600" />
            Payment details
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            Used by every &ldquo;Pay on WhatsApp&rdquo; button and shown at checkout.
          </p>
          <div className="mt-5 space-y-4">
            <TextInput
              label="WhatsApp number"
              name="whatsappNumber"
              value={form.whatsappNumber}
              onChange={(e) => set("whatsappNumber", e.target.value)}
              error={fields.whatsappNumber}
              placeholder="916200957173"
              hint="Country code + number, digits only. No +, no spaces."
            />
            <TextInput
              label="UPI ID"
              name="upiId"
              value={form.upiId}
              onChange={(e) => set("upiId", e.target.value)}
              error={fields.upiId}
              placeholder="yourname@okaxis"
              hint="Leave blank and checkout tells students to ask on WhatsApp instead."
            />
            <TextInput
              label="UPI payee name"
              name="upiName"
              value={form.upiName}
              onChange={(e) => set("upiName", e.target.value)}
              error={fields.upiName}
              placeholder="Name shown when they pay"
            />
          </div>
        </section>

        <section className="rounded-3xl border border-ink-200 bg-white p-7 shadow-soft">
          <h2 className="font-display text-lg font-bold text-ink-900">Contact</h2>
          <div className="mt-5 space-y-4">
            <TextInput
              label="Support email"
              name="supportEmail"
              type="email"
              value={form.supportEmail}
              onChange={(e) => set("supportEmail", e.target.value)}
              error={fields.supportEmail}
            />
            <TextInput
              label="Phone (as displayed)"
              name="phoneDisplay"
              value={form.phoneDisplay}
              onChange={(e) => set("phoneDisplay", e.target.value)}
              error={fields.phoneDisplay}
              placeholder="+91 62009 57173"
            />
            <TextInput
              label="Location"
              name="addressLine"
              value={form.addressLine}
              onChange={(e) => set("addressLine", e.target.value)}
              error={fields.addressLine}
              placeholder="Patna, Bihar, India"
            />
          </div>
        </section>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </form>
    </div>
  );
}
