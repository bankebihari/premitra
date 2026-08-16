import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";
import { User } from "@/models/User";
import { guardAdminApi } from "@/lib/session";

export const runtime = "nodejs";

/** GET /api/admin/requests?status=PENDING */
export async function GET(request: Request) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const status = new URL(request.url).searchParams.get("status") ?? "PENDING";
  const filter =
    status === "ALL" ? {} : { status: status as "PENDING" | "APPROVED" | "REJECTED" };

  try {
    await dbConnect();

    // Ensure the User model is registered before populate resolves the ref.
    void User;

    const [rows, counts] = await Promise.all([
      SubscriptionRequest.find(filter)
        .sort({ createdAt: -1 })
        .limit(100)
        .populate<{ userId: { _id: unknown; name: string; email: string; phone: string | null } }>(
          "userId",
          "name email phone",
        )
        .lean(),
      SubscriptionRequest.aggregate<{ _id: string; n: number }>([
        { $group: { _id: "$status", n: { $sum: 1 } } },
      ]),
    ]);

    return NextResponse.json({
      requests: rows.map((r) => ({
        id: String(r._id),
        planName: r.planName,
        amount: r.amount,
        originalAmount: r.originalAmount,
        couponCode: r.couponCode,
        discountAmount: r.discountAmount,
        payerName: r.payerName,
        utr: r.utr,
        note: r.note,
        proofPath: r.proofPath,
        status: r.status,
        adminNote: r.adminNote,
        reviewedAt: r.reviewedAt,
        createdAt: r.createdAt,
        user: r.userId
          ? {
              id: String(r.userId._id),
              name: r.userId.name,
              email: r.userId.email,
              phone: r.userId.phone,
            }
          : null,
      })),
      counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    });
  } catch (error) {
    console.error("[admin/requests GET] failed:", error);
    return NextResponse.json({ error: "Could not load requests." }, { status: 500 });
  }
}
