import { PlanCard } from "./PlanCard";
import { cn } from "@/lib/cn";
import type { PublicPlan } from "@/lib/plans";

/**
 * Lays out however many plans exist. A single plan centres in a narrow column
 * instead of stretching across a three-column grid and looking unfinished.
 */
export function PlanGrid({
  plans,
  className,
}: {
  plans: PublicPlan[];
  className?: string;
}) {
  if (plans.length === 0) return null;

  if (plans.length === 1) {
    return (
      <div className={cn("mx-auto max-w-md", className)}>
        <PlanCard plan={plans[0]} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-6",
        plans.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {plans.map((plan) => (
        <PlanCard key={plan.id} plan={plan} />
      ))}
    </div>
  );
}
