import { Suspense } from "react";
import { SubscriptionsManager } from "@/components/admin/SubscriptionsManager";

export const metadata = { title: "Subscriptions" };

export default function AdminSubscriptionsPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <SubscriptionsManager />
    </Suspense>
  );
}
