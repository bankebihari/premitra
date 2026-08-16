import { Suspense } from "react";
import { UsersManager } from "@/components/admin/UsersManager";

export const metadata = { title: "Users" };

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <UsersManager />
    </Suspense>
  );
}
