import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { issueResetToken, RESET_TOKEN_HOURS, siteUrl } from "@/lib/tokens";
import { resetEmail, sendMail } from "@/lib/mail";

export const runtime = "nodejs";

const schema = z.object({ email: z.string().trim().email() });

/*
  Always answers the same way, whether or not the address has an account.
  Telling an anonymous caller "no such user" turns this endpoint into a way to
  find out who has signed up.
*/
const SAME_ANSWER = {
  ok: true,
  message: "If that address has an account, a reset link is on its way.",
};

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid email address.", fields: { email: "Enter a valid email address." } },
      { status: 422 },
    );
  }

  const email = parsed.data.email.toLowerCase();

  try {
    await dbConnect();
    const user = await User.findOne({ email }).select("name passwordHash").lean();

    /*
      A Google-only account has no password to reset. It is answered with the
      same message rather than an explanation, for the same reason as above —
      but no token is issued, because there is nothing for it to unlock.
    */
    if (user && user.passwordHash !== null) {
      const token = await issueResetToken(email);
      const mail = resetEmail(
        user.name,
        siteUrl(`/reset-password?token=${token}&email=${encodeURIComponent(email)}`),
        RESET_TOKEN_HOURS,
      );
      await sendMail({ to: email, ...mail });
    }

    return NextResponse.json(SAME_ANSWER);
  } catch (error) {
    console.error("[auth/forgot] failed:", error);
    return NextResponse.json(SAME_ANSWER);
  }
}
