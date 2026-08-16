import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe half of the auth setup.
 *
 * Middleware runs on the Edge runtime, where Mongoose cannot run. This file is
 * therefore kept free of any database import: it only describes pages, session
 * strategy, and the token/session shape. The providers (which do hit the
 * database) live in `src/auth.ts`, which only the Node-runtime route handler
 * imports.
 */
export const authConfig = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login", error: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role ?? "USER";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        // The base JWT type carries an `unknown` index signature, so these
        // claims are narrowed here rather than relying on declaration merging.
        session.user.id = token.id as string;
        session.user.role = (token.role as "USER" | "ADMIN") ?? "USER";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
