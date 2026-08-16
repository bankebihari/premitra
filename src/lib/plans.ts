import { dbConnect } from "@/lib/mongodb";
import { Plan } from "@/models/Plan";
import { plans as fallbackPlans, type Plan as PlanContent } from "@/content/plans";

export type PublicPlan = PlanContent & { dbId: string | null };

/**
 * Plans come from the database so an admin price change is authoritative.
 * If the database is unreachable the marketing pages still render, using the
 * bundled content as a fallback — a pricing page that 500s costs more than one
 * that is briefly stale.
 */
export async function getPlans(): Promise<PublicPlan[]> {
  try {
    await dbConnect();
    const docs = await Plan.find({ isActive: true }).sort({ order: 1, price: 1 }).lean();

    if (docs.length === 0) return fallbackPlans.map(withoutDbId);

    return docs.map((doc) => ({
      dbId: String(doc._id),
      id: doc.slug,
      name: doc.name,
      price: doc.price,
      mrp: doc.mrp || doc.price,
      durationDays: doc.durationDays,
      durationLabel: describeDuration(doc.durationDays),
      tagline: doc.tagline,
      features: doc.features,
      popular: doc.popular,
      allAccess: doc.allAccess,
    }));
  } catch (error) {
    console.error("[plans] falling back to bundled content:", error);
    return fallbackPlans.map(withoutDbId);
  }
}

export async function getPlanBySlug(slug: string): Promise<PublicPlan | null> {
  const all = await getPlans();
  return all.find((p) => p.id === slug) ?? null;
}

function withoutDbId(plan: PlanContent): PublicPlan {
  return { ...plan, dbId: null };
}

function describeDuration(days: number) {
  if (days % 365 === 0) {
    const years = days / 365;
    return years === 1 ? "12 months" : `${years} years`;
  }
  if (days % 30 === 0) {
    const months = days / 30;
    return months === 1 ? "1 month" : `${months} months`;
  }
  return `${days} days`;
}
