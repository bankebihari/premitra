import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Middleware already blocks non-admins, but the layout re-checks so a direct
  // render can never leak admin data if the matcher ever changes.
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col bg-ink-50 lg:flex-row">
      <AdminSidebar adminName={admin.name ?? admin.email ?? "Admin"} />
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
