import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

/** For server components: guarantees a signed-in user or redirects to login. */
export async function requireUser(callbackUrl = "/dashboard") {
  const session = await auth();
  if (!session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  return session.user;
}

/** For server components: guarantees an admin or bounces to the user dashboard. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=%2Fadmin");
  if (session.user.role !== "ADMIN") redirect("/dashboard");
  return session.user;
}

/**
 * For API routes. Middleware already blocks /admin pages, but API handlers must
 * check independently — middleware is not a substitute for authorisation at the
 * point where data is actually written.
 */
export async function guardAdminApi() {
  const session = await auth();
  if (!session?.user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Not signed in." }, { status: 401 }),
    };
  }
  if (session.user.role !== "ADMIN") {
    return {
      user: null,
      response: NextResponse.json({ error: "Admins only." }, { status: 403 }),
    };
  }
  return { user: session.user, response: null };
}
