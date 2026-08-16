import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { submitAttempt } from "@/lib/attempts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  let body: { attemptId?: string; auto?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.attemptId || !mongoose.Types.ObjectId.isValid(body.attemptId)) {
    return NextResponse.json({ error: "Unknown attempt." }, { status: 404 });
  }

  const result = await submitAttempt(
    body.attemptId,
    session.user.id,
    Boolean(body.auto),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, attemptId: result.attemptId });
}
