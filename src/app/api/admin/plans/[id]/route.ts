import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Plan } from "@/models/Plan";
import { Subscription } from "@/models/Subscription";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { planSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/plans/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = planSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const updated = await Plan.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown plan." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That slug is already used.", fields: { slug: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/plans PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the plan." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/plans/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 404 });
  }

  try {
    await dbConnect();

    /*
      Refuse to delete a plan that people have bought. Their subscription rows
      point at it, and the sales history should stay intact. Deactivating hides
      it from the pricing page and achieves what the admin actually wants.
    */
    const sold = await Subscription.countDocuments({ planId: id });
    if (sold > 0) {
      await Plan.findByIdAndUpdate(id, { $set: { isActive: false } });
      revalidatePath("/", "layout");
      return NextResponse.json({
        ok: true,
        deactivatedInstead: true,
        message: `${sold} subscription${sold === 1 ? " uses" : "s use"} this plan, so it was hidden rather than deleted.`,
      });
    }

    const deleted = await Plan.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Unknown plan." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/plans DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the plan." }, { status: 500 });
  }
}
