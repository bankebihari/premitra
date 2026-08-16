"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { ChevronDown, LayoutDashboard, LogOut, Shield, User as UserIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Reserve the space while the session resolves so the navbar does not jump.
  if (status === "loading") {
    return <div className="h-11 w-40 animate-pulse rounded-full bg-ink-100" />;
  }

  if (!session?.user) {
    return (
      <div className={compact ? "grid grid-cols-2 gap-3" : "flex items-center gap-2"}>
        <ButtonLink
          href="/login"
          variant={compact ? "white" : "ghost"}
          size={compact ? "lg" : "md"}
          className={compact ? "border border-ink-200" : undefined}
        >
          Log in
        </ButtonLink>
        <ButtonLink href="/register" size={compact ? "lg" : "md"}>
          Start free
        </ButtonLink>
      </div>
    );
  }

  const user = session.user;
  const isAdmin = user.role === "ADMIN";
  const initial = (user.name ?? user.email ?? "?").charAt(0).toUpperCase();

  if (compact) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3 rounded-xl bg-ink-50 px-3 py-3">
          <Avatar initial={initial} image={user.image} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-900">{user.name}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
          </div>
        </div>
        <Link
          href={isAdmin ? "/admin" : "/dashboard"}
          className="rounded-xl px-3 py-3 text-base font-medium text-ink-700 hover:bg-ink-100"
        >
          {isAdmin ? "Admin panel" : "My dashboard"}
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="rounded-xl px-3 py-3 text-left text-base font-medium text-rose-600 hover:bg-rose-50"
        >
          Log out
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-ink-200 py-1.5 pl-1.5 pr-3 transition-colors hover:bg-ink-50"
      >
        <Avatar initial={initial} image={user.image} />
        <span className="max-w-28 truncate text-sm font-semibold text-ink-800">
          {user.name?.split(" ")[0] ?? "Account"}
        </span>
        <ChevronDown className="size-4 text-ink-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift"
        >
          <div className="border-b border-ink-200 px-4 py-3.5">
            <p className="truncate text-sm font-bold text-ink-900">{user.name}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
            {isAdmin && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                <Shield className="size-3" />
                Admin
              </span>
            )}
          </div>

          <div className="p-1.5">
            {isAdmin && (
              <MenuLink href="/admin" icon={Shield} label="Admin panel" />
            )}
            <MenuLink href="/dashboard" icon={LayoutDashboard} label="My dashboard" />
            <MenuLink href="/subscription" icon={UserIcon} label="My subscription" />
          </div>

          <div className="border-t border-ink-200 p-1.5">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="size-4" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100"
    >
      <Icon className="size-4 text-ink-400" />
      {label}
    </Link>
  );
}

function Avatar({ initial, image }: { initial: string; image?: string | null }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element -- avatar host is not known ahead of time
    return (
      <img
        src={image}
        alt=""
        className="size-8 shrink-0 rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
      {initial}
    </span>
  );
}
