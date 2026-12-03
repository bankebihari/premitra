import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Plan } from "@/models/Plan";
import { SubscriptionRequest } from "@/models/SubscriptionRequest";
import { savePaymentProof } from "@/lib/uploads";
import { applyCoupon } from "@/lib/coupons";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  const planSlug = String(form.get("planSlug") ?? "").trim();
  const payerName = String(form.get("payerName") ?? "").trim();
  const utr = String(form.get("utr") ?? "").trim();
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const couponCode = String(form.get("couponCode") ?? "").trim();
  const proof = form.get("proof");

  const fields: Record<string, string> = {};
  if (!payerName || payerName.length < 2) fields.payerName = "Enter the name you paid from.";
  if (!utr || utr.length < 4) {
    fields.utr = "Enter the UPI reference or UTR number from your payment app.";
  }
  if (Object.keys(fields).length > 0) {
    return NextResponse.json({ error: "Please check the form.", fields }, { status: 422 });
  }

  try {
    await dbConnect();

    const plan = await Plan.findOne({ slug: planSlug, isActive: true });
    if (!plan) {
      return NextResponse.json({ error: "That plan is no longer available." }, { status: 404 });
    }

    // One open request at a time, otherwise a double submit creates two
    // subscriptions when the admin approves both.
    const existing = await SubscriptionRequest.findOne({
      userId: session.user.id,
      status: "PENDING",
    }).select("_id");

    if (existing) {
      return NextResponse.json(
        {
          error:
            "You already have a request waiting for approval. We will review it shortly.",
        },
        { status: 409 },
      );
    }

    /*
      Re-validate the coupon here rather than trusting the discount the client
      previewed. The browser can send any code it likes; only this result is
      written to the request.
    */
    let amount = plan.price;
    let discountAmount = 0;
    let appliedCode = "";
    let couponId: string | null = null;

    if (couponCode) {
      const result = await applyCoupon(couponCode, plan.price);
      if (!result.ok) {
        return NextResponse.json(
          { error: result.error, fields: { couponCode: result.error } },
          { status: 422 },
        );
      }
      amount = result.finalAmount;
      discountAmount = result.discountAmount;
      appliedCode = result.code;
      couponId = result.couponId;
    }

    let proofPath: string | null = null;
    if (proof instanceof File && proof.size > 0) {
      const saved = await savePaymentProof(proof, session.user.id);
      if (!saved.ok) {
        return NextResponse.json(
          { error: saved.error, fields: { proof: saved.error } },
          { status: 422 },
        );
      }
      proofPath = saved.relativePath;
    }

    const created = await SubscriptionRequest.create({
      userId: session.user.id,
      planId: plan._id,
      planName: plan.name,
      // Price is read from the database, never from the form — a client cannot
      // talk us into approving a ₹1 payment for a ₹49 plan.
      amount,
      originalAmount: plan.price,
      couponCode: appliedCode,
      couponId,
      discountAmount,
      payerName,
      utr,
      note,
      proofPath,
      status: "PENDING",
    });

    return NextResponse.json({ ok: true, requestId: String(created._id) }, { status: 201 });
  } catch (error) {
    console.error("[checkout/request] failed:", error);
    return NextResponse.json(
      { error: "Could not submit your request. Please try again." },
      { status: 500 },
    );
  }
}
