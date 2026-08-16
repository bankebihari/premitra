import { NextResponse } from "next/server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors, passwordSchema } from "@/lib/validation";

export const runtime = "nodejs";

const patchSchema = z.object({
  role: z.enum(["USER", "ADMIN"]).optional(),
  isBlocked: z.boolean().optional(),
  password: passwordSchema.optional(),
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(15).optional(),
});

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/users/[id]">) {
  const { user: admin, response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown user." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  const { role, isBlocked, password, name, phone } = parsed.data;

  // Locking yourself out of the admin panel is not a recoverable mistake
  // through the UI, so refuse it here.
  if (id === admin!.id && (role === "USER" || isBlocked === true)) {
    return NextResponse.json(
      { error: "You cannot remove your own admin access or block yourself." },
      { status: 400 },
    );
  }

  const update: Record<string, unknown> = {};
  if (role) update.role = role;
  if (typeof isBlocked === "boolean") update.isBlocked = isBlocked;
  if (name) update.name = name;
  if (phone !== undefined) update.phone = phone || null;
  if (password) {
    update.passwordHash = await bcrypt.hash(password, 12);
    update.mustChangePassword = false;
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    await dbConnect();

    // Never let the last admin be demoted — that would leave the panel
    // permanently unreachable.
    if (role === "USER") {
      const admins = await User.countDocuments({ role: "ADMIN", isBlocked: false });
      if (admins <= 1) {
        return NextResponse.json(
          { error: "This is the only admin account. Promote someone else first." },
          { status: 400 },
        );
      }
    }

    const updated = await User.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown user." }, { status: 404 });

    return NextResponse.json({
      ok: true,
      user: {
        id: String(updated._id),
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isBlocked: updated.isBlocked,
      },
    });
  } catch (error) {
    console.error("[admin/users PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the user." }, { status: 500 });
  }
}
