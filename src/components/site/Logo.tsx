import Link from "next/link";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-soft",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none">
        <path
          d="M4 7.5h9M4 12h9M4 16.5h5.5"
          stroke="white"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="m15 15.4 2.6 2.6L22 13.4"
          stroke="var(--color-accent-300)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label={`${site.name} home`}
    >
      <LogoMark className="transition-transform duration-200 group-hover:-rotate-6" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-lg font-extrabold tracking-tight",
            tone === "dark" ? "text-ink-900" : "text-white",
          )}
        >
          {site.name}
        </span>
        <span
          className={cn(
            "mt-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
            tone === "dark" ? "text-ink-400" : "text-white/55",
          )}
        >
          Test Series
        </span>
      </span>
    </Link>
  );
}
