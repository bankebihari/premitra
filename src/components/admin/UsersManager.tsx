"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Ban,
  BadgeCheck,
  KeyRound,
  Loader2,
  Search,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { CreateUserDialog } from "./CreateUserDialog";
import { GrantAccessDialog, type GrantTarget } from "./GrantAccessDialog";

type Row = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "USER" | "ADMIN";
  providers: string[];
  isBlocked: boolean;
  createdByAdmin: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  /** The live subscription, if they have one — null means no access today. */
  access: { planName: string; expiresAt: string } | null;
};

export function UsersManager() {
  const params = useSearchParams();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState(params.get("role") ?? "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(params.get("new") === "1");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [grantTarget, setGrantTarget] = useState<GrantTarget | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = new URL("/api/admin/users", window.location.origin);
      if (query) url.searchParams.set("q", query);
      if (roleFilter) url.searchParams.set("role", roleFilter);

      const res = await fetch(url);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not load users.");

      setRows(body.users);
      setTotal(body.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [query, roleFilter]);

  // Debounce so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  async function patch(id: string, payload: Record<string, unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Update failed.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  function resetPassword(row: Row) {
    const next = window.prompt(
      `Set a new password for ${row.email}.\nMinimum 8 characters. Note it down — it is not shown again.`,
    );
    if (!next) return;
    if (next.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    patch(row.id, { password: next });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            Users
          </h1>
          <p className="mt-2 text-ink-500">
            {total} account{total === 1 ? "" : "s"}. Create logins, change roles,
            reset passwords and block access.
          </p>
        </div>
        <Button size="lg" onClick={() => setDialogOpen(true)}>
          <UserPlus className="size-4" />
          Create a login
        </Button>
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
        <div className="flex gap-2">
          {[
            { v: "", label: "All" },
            { v: "USER", label: "Students" },
            { v: "ADMIN", label: "Admins" },
          ].map((f) => (
            <button
              key={f.v}
              type="button"
              onClick={() => setRoleFilter(f.v)}
              className={`h-11 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                roleFilter === f.v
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
          <div>
            <p className="text-sm font-semibold text-rose-800">{error}</p>
            <p className="mt-1 text-xs text-rose-700">
              If this says the database is unreachable, add your IP to the
              MongoDB Atlas access list.
            </p>
          </div>
        </div>
      )}

      {/* List */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-soft">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20 text-ink-500">
            <Loader2 className="size-5 animate-spin" />
            Loading users…
          </div>
        ) : rows.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-semibold text-ink-700">No users found</p>
            <p className="mt-1 text-sm text-ink-500">
              {query ? "Try a different search." : "Create the first login to get started."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-200">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {row.name.charAt(0).toUpperCase()}
                </span>

                <div className="min-w-48 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink-900">{row.name}</p>
                    {row.role === "ADMIN" && (
                      <Badge tone="brand">
                        <ShieldCheck className="size-3" />
                        Admin
                      </Badge>
                    )}
                    {row.isBlocked && <Badge tone="danger">Blocked</Badge>}
                    {row.providers.includes("google") && (
                      <Badge tone="neutral">Google</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-500">
                    {row.email}
                    {row.phone ? ` · ${row.phone}` : ""}
                  </p>
                  {row.access && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      {row.access.planName} until{" "}
                      {new Date(row.access.expiresAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {busyId === row.id ? (
                    <Loader2 className="size-4 animate-spin text-ink-400" />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setGrantTarget({
                            id: row.id,
                            name: row.name,
                            email: row.email,
                            access: row.access,
                          })
                        }
                        title={
                          row.access
                            ? "Extend their access"
                            : "Give access without a payment"
                        }
                        className={`grid size-9 place-items-center rounded-xl border transition-colors ${
                          row.access
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                        }`}
                      >
                        <BadgeCheck className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resetPassword(row)}
                        title="Set a new password"
                        className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                      >
                        <KeyRound className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patch(
                            row.id,
                            { role: row.role === "ADMIN" ? "USER" : "ADMIN" },
                            row.role === "ADMIN"
                              ? `Remove admin access from ${row.email}?`
                              : `Make ${row.email} an admin? They will be able to see every student and approve payments.`,
                          )
                        }
                        title={row.role === "ADMIN" ? "Make student" : "Make admin"}
                        className="grid size-9 place-items-center rounded-xl border border-ink-200 text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                      >
                        <ShieldCheck className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patch(
                            row.id,
                            { isBlocked: !row.isBlocked },
                            row.isBlocked
                              ? undefined
                              : `Block ${row.email}? They will not be able to log in.`,
                          )
                        }
                        title={row.isBlocked ? "Unblock" : "Block"}
                        className={`grid size-9 place-items-center rounded-xl border transition-colors ${
                          row.isBlocked
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-ink-200 text-ink-500 hover:bg-rose-50 hover:text-rose-600"
                        }`}
                      >
                        <Ban className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CreateUserDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={load}
      />

      <GrantAccessDialog
        key={grantTarget?.id ?? "none"}
        target={grantTarget}
        onClose={() => setGrantTarget(null)}
        onGranted={load}
      />
    </div>
  );
}
