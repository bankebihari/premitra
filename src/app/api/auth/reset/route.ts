import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { redeemToken } from "@/lib/tokens";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().email(),
  token: z.string().trim().min(10),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
});

const FAILED = {
  error: "That reset link is no longer valid. Ask for a new one.",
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
    const issue = parsed.error.issues.find((i) => i.path[0] === "password");
    return NextResponse.json(
      {
        error: issue?.message ?? "Please check the form.",
        fields: issue ? { password: issue.message } : {},
      },
      { status: 422 },
    );
  }

  const { email, token, password } = parsed.data;

  try {
    await dbConnect();

    const redeemed = await redeemToken(email, "PASSWORD_RESET", token);
    if (!redeemed.ok) return NextResponse.json(FAILED, { status: 400 });

    const user = await User.findOne({ email: email.toLowerCase() }).select("_id");
    if (!user) return NextResponse.json(FAILED, { status: 400 });

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: await bcrypt.hash(password, 10),
          // Clearing this matters: an admin-created account being recovered by
          // its owner should not keep nagging them to change the password.
          mustChangePassword: false,
        },
        $addToSet: { providers: "credentials" },
      },
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[auth/reset] failed:", error);
    return NextResponse.json({ error: "Could not reset your password." }, { status: 500 });
  }
}
