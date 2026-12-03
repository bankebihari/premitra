import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { issueOtp, OTP_MINUTES } from "@/lib/tokens";
import { normalisePhone, sendSms } from "@/lib/sms";
import { site } from "@/content/site";

export const runtime = "nodejs";

const schema = z.object({ phone: z.string().trim().min(6).max(20) });

/** Sends a login code to a mobile number. */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  const phone = parsed.success ? normalisePhone(parsed.data.phone) : null;

  if (!phone) {
    return NextResponse.json(
      {
        error: "Enter a 10-digit Indian mobile number.",
        fields: { phone: "Enter a 10-digit Indian mobile number." },
      },
      { status: 422 },
    );
  }

  try {
    await dbConnect();

    /*
      Only numbers that already belong to an account get a code. Mobile login
      signs you in; it does not create an account, because a phone number alone
      carries no name or email to put on one — and a code sent to any number
      typed in would be a way to spend someone else's SMS budget.
    */
    const user = await User.findOne({ phone }).select("_id isBlocked").lean();

    if (!user) {
      return NextResponse.json(
        {
          error:
            "No account uses that number. Sign up with your email first, and add your number to your account.",
        },
        { status: 404 },
      );
    }

    if (user.isBlocked) {
      return NextResponse.json({ error: "That account is blocked." }, { status: 403 });
    }

    const code = await issueOtp(phone);
    await sendSms(
      phone,
      `${code} is your ${site.name} login code. It expires in ${OTP_MINUTES} minutes.`,
    );

    return NextResponse.json({ ok: true, expiresInMinutes: OTP_MINUTES });
  } catch (error) {
    console.error("[auth/otp] failed:", error);
    return NextResponse.json({ error: "Could not send a code." }, { status: 500 });
  }
}
