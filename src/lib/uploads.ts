import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Payment proofs are written to `uploads/` at the project root — outside
 * `public/`, so they are never served statically. They are readable only
 * through /api/uploads, which checks the session first.
 *
 * On a serverless host (Vercel) the filesystem is ephemeral; move this to S3
 * or Cloudinary before deploying there. Everything else stays the same because
 * only `savePaymentProof` and the read route touch the filesystem.
 */
export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");
const PROOF_DIR = "payment-proofs";

export const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export type SaveResult =
  | { ok: true; relativePath: string }
  | { ok: false; error: string };

export async function savePaymentProof(file: File): Promise<SaveResult> {
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_PROOF_BYTES) {
    return { ok: false, error: "File must be 5 MB or smaller." };
  }

  const extension = ALLOWED[file.type];
  if (!extension) {
    return { ok: false, error: "Upload a JPG, PNG, WebP image or a PDF." };
  }

  // Filename is generated, never derived from user input, so a crafted name
  // cannot traverse out of the upload directory.
  const name = `${Date.now()}-${randomUUID()}.${extension}`;
  const relativePath = `${PROOF_DIR}/${name}`;
  const absoluteDir = path.join(UPLOAD_ROOT, PROOF_DIR);

  try {
    await mkdir(absoluteDir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(absoluteDir, name), bytes);
    return { ok: true, relativePath };
  } catch (error) {
    console.error("[uploads] write failed:", error);
    return { ok: false, error: "Could not save the file. Please try again." };
  }
}

/**
 * Resolves a stored relative path to an absolute one, refusing anything that
 * escapes UPLOAD_ROOT.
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
