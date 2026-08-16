"use client";

import { SessionProvider } from "next-auth/react";

/**
 * Session is fetched client-side rather than read in the root layout, so the
 * marketing pages stay statically rendered instead of becoming dynamic.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
