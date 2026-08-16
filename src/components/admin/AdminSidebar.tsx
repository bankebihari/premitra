"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  CreditCard,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Tag,
  Users,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { cn } from "@/lib/cn";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/requests", label: "Payment requests", icon: Receipt },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/series", label: "Series", icon: BookOpen },
  { href: "/admin/questions", label: "Questions", icon: FileQuestion },
  { href: "/admin/plans", label: "Plans", icon: CreditCard },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminSidebar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <nav className="flex flex-col gap-1">
      {nav.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-brand-600 text-white"
                : "text-ink-300 hover:bg-white/10 hover:text-white",
            )}
          >
            <item.icon className="size-4.5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-ink-200 bg-white px-5 py-3 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-base font-extrabold text-ink-900">
            Admin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="grid size-10 place-items-center rounded-xl border border-ink-200 text-ink-700"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="sticky top-14 z-40 border-b border-white/10 bg-ink-950 p-4 lg:hidden">
          {links}
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-ink-950 p-5 lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5 px-1">
          <LogoMark />
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-extrabold text-white">
              Admin panel
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
              Control centre
            </span>
          </span>
        </Link>

        <div className="mt-8 flex-1">{links}</div>

        <div className="border-t border-white/10 pt-4">
          <p className="px-3.5 text-xs text-ink-500">Signed in as</p>
          <p className="truncate px-3.5 text-sm font-semibold text-white">{adminName}</p>
          <Link
            href="/"
            className="mt-3 block rounded-xl px-3.5 py-2 text-sm font-medium text-ink-300 hover:bg-white/10 hover:text-white"
          >
            View public site
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-400 hover:bg-rose-500/10"
          >
            <LogOut className="size-4" />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
