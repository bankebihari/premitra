import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { authConfig } from "@/auth.config";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { loginSchema } from "@/lib/validation";
import { redeemToken } from "@/lib/tokens";
import { normalisePhone } from "@/lib/sms";

export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

const providers: NextAuthConfig["providers"] = [
  Credentials({
    id: "credentials",
    name: "Email and password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(raw) {
      const parsed = loginSchema.safeParse(raw);
      if (!parsed.success) return null;

      await dbConnect();
      const user = await User.findOne({ email: parsed.data.email }).select(
        "+passwordHash",
      );

      // Same null for "no such user", "Google-only account" and "wrong
      // password" — never reveal which, or the form becomes an account probe.
      if (!user?.passwordHash || user.isBlocked) return null;

      const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!ok) return null;

      await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        image: user.image ?? undefined,
        role: user.role,
      };
    },
  }),
  Credentials({
    id: "phone-otp",
    name: "Mobile number",
    credentials: {
      phone: { label: "Mobile number", type: "tel" },
      code: { label: "Code", type: "text" },
    },
    /*
      Signs in an existing account whose number matches. It never creates one:
      the code is only ever sent to a number already on an account, and a
      phone number on its own carries no name or email to open one with.
    */
    async authorize(raw) {
      const phone = normalisePhone(String(raw?.phone ?? ""));
      const code = String(raw?.code ?? "").trim();

      if (!phone || !/^[0-9]{6}$/.test(code)) return null;

      const redeemed = await redeemToken(phone, "PHONE_LOGIN", code);
      if (!redeemed.ok) return null;

      await dbConnect();
      const user = await User.findOne({ phone });
      if (!user || user.isBlocked) return null;

      await User.updateOne(
        { _id: user._id },
        { $set: { lastLoginAt: new Date() }, $addToSet: { providers: "phone" } },
      );

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        image: user.image ?? undefined,
        role: user.role,
      };
    },
  }),
];

// Only register Google once real credentials exist, otherwise Auth.js throws
// at startup and takes the whole login page down with it.
if (googleEnabled) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,

    async jwt({ token, user, account }) {
      if (!user) return token;

      if (account?.provider === "google") {
        const doc = await upsertGoogleUser({
          email: user.email,
          name: user.name,
          image: user.image,
        });
        if (!doc) return token;
        token.id = doc.id;
        token.role = doc.role;
        return token;
      }

      token.id = user.id as string;
      token.role = user.role ?? "USER";
      return token;
    },

    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;
      if (!user.email) return false;

      await dbConnect();
      const existing = await User.findOne({ email: user.email.toLowerCase() });
      return !existing?.isBlocked;
    },
  },
});

/**
 * Finds or creates the local account behind a Google sign-in.
 * Matching is by email, so a user who registered with a password and later
 * uses Google lands on the same account.
 */
async function upsertGoogleUser(profile: {
  email?: string | null;
  name?: string | null;
  image?: string | null;
}) {
  if (!profile.email) return null;
  await dbConnect();

  const email = profile.email.toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        // Keep an already-uploaded avatar; only fill it in if empty.
        $set: {
          lastLoginAt: new Date(),
          ...(existing.image ? {} : { image: profile.image ?? null }),
        },
        $addToSet: { providers: "google" },
      },
    );
    return { id: existing._id.toString(), role: existing.role };
  }

  const created = await User.create({
    name: profile.name?.trim() || email.split("@")[0],
    email,
    image: profile.image ?? null,
    providers: ["google"],
    role: "USER",
    lastLoginAt: new Date(),
  });

  return { id: created._id.toString(), role: created.role };
}
