import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";
import { PaymentProof } from "@/models/PaymentProof";
import { contentTypeFor, proofIdFromPath, resolveUploadPath } from "@/lib/uploads";

export const runtime = "nodejs";

/*
  Never cached. These files are authorised per-user, and a cached copy survives
  a logout: on a shared computer the next person to sign in could be served the
  previous student's payment screenshot straight from the browser cache,
  without the request ever reaching this check.
*/
const HEADERS = {
  "Cache-Control": "private, no-store, max-age=0, must-revalidate",
  "Content-Disposition": "inline",
};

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

  try {
    await dbConnect();

    /*
      Authorisation is decided by the request that owns the proof, whichever
      way the bytes are stored. An orphaned file has no owner and so is not
      served to anyone.
    */
    const owner = await SubscriptionRequest.findOne({ proofPath: relativePath })
      .select("userId")
      .lean();

    if (!owner) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const isOwner = String(owner.userId) === session.user.id;
    const isAdmin = session.user.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Not allowed." }, { status: 403 });
    }

    // Current storage: bytes in the database.
    const proofId = proofIdFromPath(relativePath);
    if (proofId) {
      /*
        Deliberately not .lean(). A lean read hands back the raw BSON Binary
        rather than a Buffer, and new Uint8Array(Binary) is silently empty, so
        every proof would be served as a valid 200 with zero bytes — an empty
        box in the admin panel with nothing in the logs to explain it.
      */
      const proof = await PaymentProof.findById(proofId);
      if (!proof) return NextResponse.json({ error: "File missing." }, { status: 404 });

      return new NextResponse(new Uint8Array(proof.data), {
        headers: { ...HEADERS, "Content-Type": proof.contentType },
      });
    }

    // Legacy storage: a file written to disk before proofs moved to the database.
    const absolute = resolveUploadPath(relativePath);
    if (!absolute) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const bytes = await readFile(absolute);
    return new NextResponse(new Uint8Array(bytes), {
      headers: { ...HEADERS, "Content-Type": contentTypeFor(absolute) },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
      return NextResponse.json({ error: "File missing." }, { status: 404 });
    }
    console.error("[uploads GET] failed:", error);
    return NextResponse.json({ error: "Could not read the file." }, { status: 500 });
  }
}
