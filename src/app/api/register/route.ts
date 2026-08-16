import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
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

  const { name, email, phone, password } = parsed.data;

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

    await User.create({
      name,
      email,
      phone: phone || null,
      passwordHash,
      providers: ["credentials"],
      role: "USER",
    });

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
