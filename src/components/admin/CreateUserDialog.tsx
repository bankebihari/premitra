"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy, Loader2, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/auth/Field";

type Created = { name: string; email: string; password: string; role: string };

/** Readable but random — the admin will be reading this aloud or pasting it. */
function generatePassword() {
  const words = ["study", "focus", "prep", "learn", "solve", "revise", "target"];
  const word = words[Math.floor(Math.random() * words.length)];
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}@${digits}`;
}

export function CreateUserDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [password, setPassword] = useState(generatePassword());
  const [role, setRole] = useState<"USER" | "ADMIN">("USER");
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  function reset() {
    setError(null);
    setFields({});
    setCreated(null);
    setCopied(false);
    setRole("USER");
    setPassword(generatePassword());
    formRef.current?.reset();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFields({});
    setPending(true);

    const data = new FormData(event.currentTarget);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      password: String(data.get("password") ?? ""),
      role,
      mustChangePassword: data.get("mustChange") === "on",
    };

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const body = await res.json().catch(() => ({}));
    setPending(false);

    if (!res.ok) {
      setError(body.error ?? "Could not create the user.");
      setFields(body.fields ?? {});
      return;
    }

    setCreated({
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role,
    });
    onCreated();
  }

  async function copyCredentials() {
    if (!created) return;
    const text = `Login: ${created.email}\nPassword: ${created.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the text and copy it manually.");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <div className="my-auto w-full max-w-lg rounded-3xl border border-ink-200 bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-200 px-6 py-5">
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink-900">
              {created ? "Login created" : "Create a login"}
            </h2>
            <p className="mt-0.5 text-sm text-ink-500">
              {created
                ? "Share these details with the student."
                : "Set the email and password for this account yourself."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="grid size-9 place-items-center rounded-xl text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {created ? (
          <div className="px-6 py-6">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center gap-2 text-emerald-700">
                <Check className="size-5" />
                <p className="font-bold">{created.name} can now log in</p>
              </div>

              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex gap-3">
                  <dt className="w-20 shrink-0 font-semibold text-ink-500">Email</dt>
                  <dd className="font-mono font-semibold break-all text-ink-900">
                    {created.email}
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-20 shrink-0 font-semibold text-ink-500">Password</dt>
                  <dd className="font-mono font-semibold text-ink-900">
                    {created.password}
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-20 shrink-0 font-semibold text-ink-500">Role</dt>
                  <dd className="font-semibold text-ink-900">{created.role}</dd>
                </div>
              </dl>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-ink-500">
              This password is shown once and is not recoverable afterwards — it
              is stored only as a hash. If it is lost, set a new one from the
              user list.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button type="button" onClick={copyCredentials} size="lg" className="flex-1">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy login details"}
              </Button>
              <Button
                type="button"
                variant="white"
                size="lg"
                className="flex-1 border border-ink-200"
                onClick={reset}
              >
                Create another
              </Button>
            </div>
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} className="space-y-4 px-6 py-6">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                <p className="text-sm text-rose-700">{error}</p>
              </div>
            )}

            <Field label="Full name" name="name" placeholder="Student name" error={fields.name} />
            <Field
              label="Email address"
              name="email"
              type="email"
              placeholder="student@example.com"
              error={fields.email}
            />
            <Field
              label="Mobile number"
              name="phone"
              type="tel"
              placeholder="10-digit number"
              required={false}
              error={fields.phone}
            />

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-semibold text-ink-800">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setPassword(generatePassword())}
                  className="flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
                >
                  <RefreshCw className="size-3" />
                  Generate
                </button>
              </div>
              <input
                id="password"
                name="password"
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`mt-1.5 h-12 w-full rounded-xl border bg-white px-4 font-mono text-[15px] text-ink-900 focus:outline-none focus:ring-4 ${
                  fields.password
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-ink-200 focus:border-brand-500 focus:ring-brand-500/15"
                }`}
              />
              <p
                className={`mt-1.5 text-xs ${fields.password ? "font-medium text-rose-600" : "text-ink-400"}`}
              >
                {fields.password ??
                  "Shown in plain text so you can pass it on. Minimum 8 characters."}
              </p>
            </div>

            <div>
              <span className="block text-sm font-semibold text-ink-800">Role</span>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                {(["USER", "ADMIN"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`h-12 rounded-xl border-2 text-sm font-semibold transition-colors ${
                      role === r
                        ? "border-brand-500 bg-brand-50 text-brand-700"
                        : "border-ink-200 text-ink-600 hover:border-ink-300"
                    }`}
                  >
                    {r === "USER" ? "Student" : "Admin"}
                  </button>
                ))}
              </div>
              {role === "ADMIN" && (
                <p className="mt-2 text-xs font-medium text-accent-600">
                  Admins can see every student, approve payments and edit all
                  content. Only do this for people you trust.
                </p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-sm text-ink-600">
              <input
                type="checkbox"
                name="mustChange"
                className="mt-0.5 size-4 shrink-0 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
              />
              Flag this account to change its password on first login
            </label>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="white"
                size="lg"
                className="flex-1 border border-ink-200"
                onClick={() => {
                  reset();
                  onClose();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="lg" className="flex-1" disabled={pending}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                {pending ? "Creating…" : "Create login"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
