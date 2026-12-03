import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Notification } from "@/models/Notification";

export const runtime = "nodejs";

/** The bell's contents: the newest twenty, and how many are unread. */
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  try {
    await dbConnect();

    const [rows, unread] = await Promise.all([
      Notification.find({ userId: session.user.id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Notification.countDocuments({ userId: session.user.id, readAt: null }),
    ]);

    return NextResponse.json({
      unread,
      notifications: rows.map((n) => ({
        id: String(n._id),
        title: n.title,
        body: n.body,
        href: n.href,
        kind: n.kind,
        read: n.readAt !== null,
        createdAt: n.createdAt,
      })),
    });
  } catch (error) {
    console.error("[notifications GET] failed:", error);
    return NextResponse.json({ error: "Could not load notifications." }, { status: 500 });
  }
}

/** Marks everything read. Opening the bell is the acknowledgement. */
export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  try {
    await dbConnect();
    await Notification.updateMany(
      { userId: session.user.id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[notifications POST] failed:", error);
    return NextResponse.json({ error: "Could not update notifications." }, { status: 500 });
  }
}
