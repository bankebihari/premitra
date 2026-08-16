import Link from "next/link";
import { Check } from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { site } from "@/content/site";

const perks = [
  "3 complete tests free, including a full mock",
  "Written solution behind every question",
  "Progress and weakness tracking",
  "No card required, nothing auto-renews",
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100vh-4.5rem)] lg:grid-cols-2">
      {/* Form side */}
      <div className="flex items-center justify-center px-5 py-14 sm:px-8">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
            {title}
          </h1>
          <p className="mt-2 text-base text-ink-500">{subtitle}</p>

          <div className="mt-7">{children}</div>

          <div className="mt-7 text-center text-sm text-ink-500">{footer}</div>
        </div>
      </div>

      {/* Brand side */}
      <div className="bg-aurora relative hidden overflow-hidden lg:flex lg:items-center">
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
        <div className="relative px-14 py-16">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              {site.name}
            </span>
          </Link>

          <h2 className="mt-10 max-w-md font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-white text-balance">
            Practice like it&rsquo;s{" "}
            <span className="text-gradient">the real exam day</span>
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink-300">
            {site.description}
          </p>

          <ul className="mt-9 space-y-3.5">
            {perks.map((perk) => (
              <li key={perk} className="flex items-start gap-3 text-sm text-ink-300">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check className="size-3" />
                </span>
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
