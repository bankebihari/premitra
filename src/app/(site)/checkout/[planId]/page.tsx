import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CircleCheckBig } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { CheckoutPanel } from "@/components/checkout/CheckoutPanel";
import { requireUser } from "@/lib/session";
import { getPlanBySlug } from "@/lib/plans";
import { getSettings } from "@/lib/settings";
import { getAccessState } from "@/lib/access";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/checkout/[planId]">) {
  const { planId } = await params;
  const plan = await getPlanBySlug(planId);
  return { title: plan ? `Checkout — ${plan.name}` : "Checkout" };
}

export default async function CheckoutPage({ params }: PageProps<"/checkout/[planId]">) {
  const { planId } = await params;
  const user = await requireUser(`/checkout/${planId}`);

  const [plan, settings, access] = await Promise.all([
    getPlanBySlug(planId),
    getSettings(),
    getAccessState(user.id),
  ]);

  if (!plan) notFound();

  // Already waiting on us — send them to the status page instead of letting
  // them file a second request.
  if (access.pendingRequest) redirect("/subscription");


  return (
    <Container className="max-w-5xl py-12 sm:py-16">
      <Link
        href="/pricing"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="size-4" />
        Back to plans
      </Link>

      <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
        Complete your subscription
      </h1>
      <p className="mt-2 text-ink-500">
        Two steps: pay us by UPI, then tell us you have paid.
      </p>

      {/*
        A subscriber who lands here is renewing, not buying access they are
        missing. Saying so stops them paying twice for the same months, which
        is the mistake this page would otherwise let them make silently.
      */}
      {access.subscription && (
        <div className="mt-8 flex flex-wrap items-center gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <CircleCheckBig className="size-6 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold text-emerald-900">
              {access.subscription.planName} is already active
            </p>
            <p className="mt-1 text-sm text-emerald-800">
              Every published test is unlocked for you until{" "}
              {access.subscription.expiresAt.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
              . You only need to pay below if you are extending beyond that
              date.
            </p>
          </div>
          <ButtonLink href="/dashboard" size="lg">
            Go to your tests
          </ButtonLink>
        </div>
      )}

      <CheckoutPanel
        plan={{
          id: plan.id,
          name: plan.name,
          price: plan.price,
          mrp: plan.mrp,
          durationLabel: plan.durationLabel,
          features: plan.features,
          popular: Boolean(plan.popular),
        }}
        settings={{
          brandName: settings.brandName,
          whatsappNumber: settings.whatsappNumber,
          upiId: settings.upiId,
          upiName: settings.upiName,
        }}
        payer={{
          id: user.id,
          name: user.name ?? "",
          email: user.email ?? "",
        }}
      />

      <div className="mt-10 text-center">
        <ButtonLink href="/faq" variant="white" size="lg" className="border border-ink-200">
          Read payment FAQs
        </ButtonLink>
      </div>
    </Container>
  );
}
