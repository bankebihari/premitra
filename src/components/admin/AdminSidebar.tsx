"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  BadgeCheck,
  BookOpen,
  CreditCard,
  FileQuestion,
  GraduationCap,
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
  { href: "/admin/subscriptions", label: "Subscriptions", icon: BadgeCheck },
  { href: "/admin/series", label: "Series", icon: BookOpen },
  { href: "/admin/questions", label: "Questions", icon: FileQuestion },
  { href: "/admin/syllabus", label: "Exams & syllabus", icon: GraduationCap },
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

  /*
    Identity plus the two account actions. Rendered in both the desktop
    sidebar and the mobile drawer — without it in the drawer there is no way
    to sign out on a narrow screen.
  */
  const accountActions = (
    <>
      <p className="px-3.5 text-xs text-ink-500">Signed in as</p>
      <p className="truncate px-3.5 text-sm font-semibold text-white">{adminName}</p>
      <Link
        href="/"
        onClick={() => setOpen(false)}
        className="mt-3 block rounded-xl px-3.5 py-2 text-sm font-medium text-ink-300 hover:bg-white/10 hover:text-white"
      >
        View public site
      </Link>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          signOut({ callbackUrl: "/" });
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-400 hover:bg-rose-500/10"
      >
        <LogOut className="size-4" />
        Log out
      </button>
    </>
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
        <div className="sticky top-14 z-40 max-h-[calc(100vh-3.5rem)] overflow-y-auto border-b border-white/10 bg-ink-950 p-4 lg:hidden">
          {links}
          <div className="mt-4 border-t border-white/10 pt-4">{accountActions}</div>
        </div>
      )}

      {/*
        h-screen with no scroll container clipped the footer on short
        viewports: the nav could not shrink, so "View public site" and
        "Log out" were pushed below the fold with no way to reach them.
        The links now scroll and the footer stays pinned.
      */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-hidden bg-ink-950 p-5 lg:flex">
        <Link href="/admin" className="flex shrink-0 items-center gap-2.5 px-1">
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

        <div className="mt-8 min-h-0 flex-1 overflow-y-auto">{links}</div>

        <div className="mt-4 shrink-0 border-t border-white/10 pt-4">{accountActions}</div>
      </aside>
    </>
  );
}
