import Link from "next/link";
import { Construction } from "lucide-react";

/** Placeholder for admin sections whose build phase has not started yet. */
export function AdminStub({
  title,
  description,
  phase,
  willInclude,
}: {
  title: string;
  description: string;
  phase: string;
  willInclude: string[];
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
        {title}
      </h1>
      <p className="mt-2 text-ink-500">{description}</p>

      <div className="mt-8 rounded-3xl border border-dashed border-ink-300 bg-white p-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-accent-100 text-accent-600">
          <Construction className="size-6" />
        </span>
        <h2 className="mt-5 font-display text-lg font-bold text-ink-900">
          Not built yet — {phase}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
          This screen is planned and its data model already exists. When the
          phase is built it will include:
        </p>
        <ul className="mt-4 space-y-2">
          {willInclude.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-ink-600">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
              {item}
            </li>
          ))}
        </ul>
        <Link
          href="/admin"
          className="mt-6 inline-block text-sm font-semibold text-brand-700 underline underline-offset-4"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
