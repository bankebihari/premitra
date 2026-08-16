import { Check, Minus } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import type { Plan } from "@/content/plans";

export function PlanCard({ plan }: { plan: Plan }) {
  const save = Math.round(((plan.mrp - plan.price) / plan.mrp) * 100);

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-3xl border p-7 transition-shadow",
        plan.popular
          ? "border-brand-300 bg-white shadow-lift ring-2 ring-brand-500/20"
          : "border-ink-200 bg-white shadow-soft hover:shadow-lift",
      )}
    >
      {plan.popular && (
        <span className="absolute -top-3 left-7 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-white shadow-soft">
          Most popular
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-extrabold text-ink-900">
            {plan.name}
          </h3>
          <p className="mt-1 text-sm text-ink-500">{plan.tagline}</p>
        </div>
        {save > 0 && <Badge tone="accent">Save {save}%</Badge>}
      </div>

      <div className="mt-6 flex items-baseline gap-2">
        <span className="font-display text-4xl font-extrabold tracking-tight text-ink-900">
          ₹{plan.price}
        </span>
        {/* Only show a struck-through price when it is a genuine reduction. */}
        {plan.mrp > plan.price && (
          <span className="text-base text-ink-400 line-through">₹{plan.mrp}</span>
        )}
      </div>
      <p className="mt-1.5 text-sm font-medium text-ink-500">
        for {plan.durationLabel} · one-time payment
      </p>

      <ul className="mt-6 flex-1 space-y-3 border-t border-ink-200 pt-6">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm text-ink-700">
            <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            <span>{f}</span>
          </li>
        ))}
        {plan.notIncluded?.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm text-ink-400">
            <Minus className="mt-0.5 size-4 shrink-0" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {/* Middleware sends signed-out visitors to /login and back here after. */}
      <ButtonLink
        href={`/checkout/${plan.id}`}
        variant={plan.popular ? "primary" : "white"}
        size="lg"
        className={cn("mt-7 w-full", !plan.popular && "border border-ink-200")}
      >
        Choose {plan.name}
      </ButtonLink>
    </div>
  );
}
