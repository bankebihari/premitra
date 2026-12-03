import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Subscription } from "@/models/Subscription";
import { adminCreateUserSchema, fieldErrors } from "@/lib/validation";
import { guardAdminApi } from "@/lib/session";

export const runtime = "nodejs";

/** GET /api/admin/users?q=&role=&page= — paginated user list. */
export async function GET(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const role = url.searchParams.get("role") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = 25;

  const filter: Record<string, unknown> = {};
  if (q) {
    // Escaped so a user typing "a.b" cannot inject a regex.
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
      { phone: { $regex: safe, $options: "i" } },
    ];
  }
  if (role === "USER" || role === "ADMIN") filter.role = role;

  try {
    await dbConnect();
    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    /*
      Who currently holds access, in one query for the whole page. The list is
      where an admin decides whether to grant somebody access, and that
      decision is unsafe without knowing whether they already have it — the
      grant stacks, so a careless second grant quietly doubles the period.
    */
    const now = new Date();
    const live = await Subscription.find({
      userId: { $in: users.map((u) => u._id) },
      status: "ACTIVE",
      expiresAt: { $gt: now },
    })
      .sort({ expiresAt: -1 })
      .select("userId planName expiresAt")
      .lean();

    const accessByUser = new Map<string, (typeof live)[number]>();
    for (const row of live) {
      // Sorted by expiry, so the first one seen for a user is the furthest out.
      const key = String(row.userId);
      if (!accessByUser.has(key)) accessByUser.set(key, row);
    }

    return NextResponse.json({
      users: users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        providers: u.providers,
        isBlocked: u.isBlocked,
        createdByAdmin: u.createdByAdmin,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        access: (() => {
          const row = accessByUser.get(String(u._id));
          return row
            ? { planName: row.planName, expiresAt: row.expiresAt }
            : null;
        })(),
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("[admin/users GET] failed:", error);
    return NextResponse.json({ error: "Could not load users." }, { status: 500 });
  }
}

/** POST /api/admin/users — create a login for a user by hand. */
export async function POST(request: Request) {
  const { user: admin, response } = await guardAdminApi();
  if (response) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = adminCreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  const { name, email, phone, password, role, mustChangePassword } = parsed.data;

  try {
    await dbConnect();

    const existing = await User.findOne({ email }).select("_id");
    if (existing) {
      return NextResponse.json(
        {
          error: "That email already has an account.",
          fields: { email: "Already registered." },
        },
        { status: 409 },
      );
    }

    const created = await User.create({
      name,
      email,
      phone: phone || null,
      passwordHash: await bcrypt.hash(password, 12),
      role,
      providers: ["credentials"],
      createdByAdmin: true,
      mustChangePassword,
    });

    console.info(`[admin/users] ${admin!.email} created ${email} as ${role}`);

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: String(created._id),
          name: created.name,
          email: created.email,
          role: created.role,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: "That email already has an account.", fields: { email: "Already registered." } },
        { status: 409 },
      );
    }
    console.error("[admin/users POST] failed:", error);
    return NextResponse.json({ error: "Could not create the user." }, { status: 500 });
  }
}
