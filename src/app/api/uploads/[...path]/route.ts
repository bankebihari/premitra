import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";
import { contentTypeFor, resolveUploadPath } from "@/lib/uploads";

export const runtime = "nodejs";

/**
 * Serves a payment proof to the person who uploaded it, or to an admin.
 * Payment screenshots often show a phone number, bank name and balance, so
 * they must never be publicly addressable.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/uploads/[...path]">) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { path: segments } = await ctx.params;
  const relativePath = segments.join("/");

  const absolute = resolveUploadPath(relativePath);
  if (!absolute) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    await dbConnect();
    const owner = await SubscriptionRequest.findOne({ proofPath: relativePath })
      .select("userId")
      .lean();

    if (!owner) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const isOwner = String(owner.userId) === session.user.id;
    const isAdmin = session.user.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Not allowed." }, { status: 403 });
    }

    const bytes = await readFile(absolute);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentTypeFor(absolute),
        /*
          Never cached. These files are authorised per-user, and a cached copy
          survives a logout: on a shared computer the next person to sign in
          could be served the previous student's payment screenshot straight
          from the browser cache, without the request ever reaching this check.
        */
        "Cache-Control": "private, no-store, max-age=0, must-revalidate",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
      return NextResponse.json({ error: "File missing." }, { status: 404 });
    }
    console.error("[uploads GET] failed:", error);
    return NextResponse.json({ error: "Could not read the file." }, { status: 500 });
  }
}
