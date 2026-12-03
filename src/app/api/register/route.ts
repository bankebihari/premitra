import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { sendMail, welcomeEmail } from "@/lib/mail";
import { siteUrl } from "@/lib/tokens";
import { findReferrer } from "@/lib/referrals";
import { notifyUser } from "@/lib/notifications";
import { fieldErrors, registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  const { name, email, phone, password, referralCode } = parsed.data;

  try {
    await dbConnect();

    const existing = await User.findOne({ email }).select("_id");
    if (existing) {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fields: { email: "This email is already registered. Try logging in." },
        },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const referrer = referralCode ? await findReferrer(referralCode) : null;

    const created = await User.create({
      name,
      email,
      phone: phone || null,
      passwordHash,
      providers: ["credentials"],
      role: "USER",
      referredBy: referrer?._id ?? null,
    });

    if (referrer) {
      // Told straight away, because the whole point of sharing a code is
      // seeing that it worked.
      await notifyUser(referrer._id, {
        title: `${name.split(" ")[0]} joined with your code`,
        body: "That is one more person using your referral code.",
        href: "/refer",
      }).catch((error) => console.error("[register] referral notice failed:", error));
    }

    void created;

    /*
      Awaited, but it cannot fail the registration: sendMail swallows its own
      errors and logs instead, so a misconfigured mail server never stops
      somebody creating an account.
    */
    const mail = welcomeEmail(name, siteUrl("/dashboard"));
    await sendMail({ to: email, ...mail });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    // A duplicate can still slip through between the check and the insert.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fields: { email: "This email is already registered. Try logging in." },
        },
        { status: 409 },
      );
    }

    // Distinguish "our database is down" from "your input was bad", so the
    // user is not left thinking they typed something wrong.
    if ((error as Error)?.name === "MongooseServerSelectionError") {
      console.error("[register] database unreachable:", (error as Error).message);
      return NextResponse.json(
        { error: "We could not reach the server. Please try again in a moment." },
        { status: 503 },
      );
    }

    console.error("[register] failed:", error);
    return NextResponse.json(
      { error: "Could not create the account. Please try again." },
      { status: 500 },
    );
  }
}
