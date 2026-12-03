import path from "node:path";
import { dbConnect } from "@/lib/mongodb";
import { PaymentProof } from "@/models/PaymentProof";

/**
 * Payment proofs are stored in the database, not on disk.
 *
 * The filesystem version of this worked locally and failed on the deployed
 * site: a serverless function's filesystem is read-only apart from /tmp, so
 * `mkdir` threw and a student who attached a screenshot got "Could not save
 * the file" and could not submit their payment at all.
 *
 * Stored proofs are addressed as `db/<id>` and are readable only through
 * /api/uploads, which checks the session first. Paths written by the older
 * filesystem version still resolve, so existing requests keep working.
 */
export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export type SaveResult =
  | { ok: true; relativePath: string }
  | { ok: false; error: string };

export async function savePaymentProof(file: File, userId: string): Promise<SaveResult> {
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_PROOF_BYTES) {
    return { ok: false, error: "File must be 5 MB or smaller." };
  }
  if (!ALLOWED.has(file.type)) {
    return { ok: false, error: "Upload a JPG, PNG, WebP image or a PDF." };
  }

  try {
    await dbConnect();
    const created = await PaymentProof.create({
      userId,
      contentType: file.type,
      size: file.size,
      data: Buffer.from(await file.arrayBuffer()),
    });
    // Keeps the /api/uploads/<path> URL shape the admin screen already uses.
    return { ok: true, relativePath: `db/${String(created._id)}` };
  } catch (error) {
    console.error("[uploads] store failed:", error);
    return { ok: false, error: "Could not save the file. Please try again." };
  }
}

/** The stored id for a `db/<id>` path, or null for a legacy disk path. */
export function proofIdFromPath(relativePath: string): string | null {
  const match = /^db\/([a-f0-9]{24})$/i.exec(relativePath);
  return match ? match[1] : null;
}

/**
 * Resolves a legacy on-disk path to an absolute one, refusing anything that
 * escapes UPLOAD_ROOT. Only used for proofs uploaded before the move.
 */
export function resolveUploadPath(relativePath: string): string | null {
  const absolute = path.resolve(UPLOAD_ROOT, relativePath);
  const root = path.resolve(UPLOAD_ROOT);
  if (absolute !== root && !absolute.startsWith(root + path.sep)) return null;
  return absolute;
}

export function contentTypeFor(filePath: string) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".pdf") return "application/pdf";
  return "image/jpeg";
}
