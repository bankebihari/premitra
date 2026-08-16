import Link from "next/link";
import { ArrowRight, Receipt, ShieldCheck, UserPlus, Users } from "lucide-react";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Subscription } from "@/models/Subscription";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

async function loadStats() {
  try {
    await dbConnect();
    const now = new Date();
    const [users, admins, pending, activeSubs] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: "ADMIN" }),
      SubscriptionRequest.countDocuments({ status: "PENDING" }),
      Subscription.countDocuments({ status: "ACTIVE", expiresAt: { $gt: now } }),
    ]);
    return { users, admins, pending, activeSubs, error: null as string | null };
  } catch (error) {
    console.error("[admin dashboard] stats failed:", error);
    return {
      users: 0,
      admins: 0,
      pending: 0,
      activeSubs: 0,
      error: "Could not reach the database.",
    };
  }
}

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  const stats = await loadStats();

  const cards = [
    { label: "Total users", value: stats.users, icon: Users, href: "/admin/users" },
    { label: "Admins", value: stats.admins, icon: ShieldCheck, href: "/admin/users?role=ADMIN" },
    { label: "Pending payments", value: stats.pending, icon: Receipt, href: "/admin/requests" },
    {
      label: "Active subscriptions",
      value: stats.activeSubs,
      icon: ShieldCheck,
      href: "/admin/users",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <header>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Welcome back, {admin.name?.split(" ")[0] ?? "Admin"}
        </h1>
        <p className="mt-2 text-ink-500">
          Approve payments, manage students, and keep the question bank current.
        </p>
      </header>

      {stats.error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5">
          <p className="font-semibold text-rose-800">{stats.error}</p>
          <p className="mt-1 text-sm text-rose-700">
            Check that your current IP address is on the MongoDB Atlas access
            list, then reload this page.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group rounded-2xl border border-ink-200 bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            <div className="flex items-center justify-between">
              <card.icon className="size-5 text-brand-600" />
              <ArrowRight className="size-4 text-ink-300 transition-transform group-hover:translate-x-0.5" />
            </div>
            <p className="mt-4 font-display text-3xl font-extrabold text-ink-900">
              {card.value}
            </p>
            <p className="mt-1 text-sm font-medium text-ink-500">{card.label}</p>
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-display text-lg font-bold text-ink-900">Quick actions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link
            href="/admin/users?new=1"
            className="flex items-start gap-4 rounded-2xl border border-ink-200 bg-white p-6 shadow-soft transition-shadow hover:shadow-lift"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white">
              <UserPlus className="size-5" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-ink-900">
                Create a login for a student
              </p>
              <p className="mt-1 text-sm text-ink-500">
                Set their email and password yourself — useful for offline or
                cash sign-ups.
              </p>
            </div>
          </Link>

          <Link
            href="/admin/requests"
            className="flex items-start gap-4 rounded-2xl border border-ink-200 bg-white p-6 shadow-soft transition-shadow hover:shadow-lift"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-400 text-ink-900">
              <Receipt className="size-5" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-ink-900">
                Review payment requests
                {stats.pending > 0 && (
                  <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                    {stats.pending}
                  </span>
                )}
              </p>
              <p className="mt-1 text-sm text-ink-500">
                Check the UPI reference and screenshot, then approve to unlock
                access.
              </p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
