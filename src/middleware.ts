import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

// Edge-safe: authConfig carries no database imports.
const { auth } = NextAuth(authConfig);

const ADMIN_PREFIX = "/admin";
const USER_PROTECTED = [
  "/dashboard",
  "/subscription",
  "/checkout",
  "/test",
  "/result",
  "/leaderboard",
  "/performance",
  "/saved",
  "/practice",
  "/refer",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  const needsAdmin = pathname.startsWith(ADMIN_PREFIX);
  const needsAuth =
    needsAdmin || USER_PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!needsAuth) return NextResponse.next();

  if (!user) {
    const login = new URL("/login", req.nextUrl.origin);
    // Send them back where they were headed once they sign in.
    login.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return NextResponse.redirect(login);
  }

  if (needsAdmin && user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }

  // Admins landing on the plain dashboard get sent to their own home.
  if (pathname === "/dashboard" && user.role === "ADMIN") {
    return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
      Everything except Next internals, the auth API itself, and static files.
      Skipping /api/auth matters: redirecting the sign-in callback would break
      the OAuth handshake.
    */
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico)$).*)",
  ],
};
