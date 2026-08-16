import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Series } from "@/models/Series";
import { Test } from "@/models/Test";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { seriesSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/series/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown series." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = seriesSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const updated = await Series.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown series." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That slug is already used.", fields: { slug: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/series PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the series." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/series/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown series." }, { status: 404 });
  }

  try {
    await dbConnect();

    /*
      Refuse rather than cascade. Deleting a series would orphan its tests,
      questions and every attempt students have made against them — far too
      destructive to trigger from one button.
    */
    const testCount = await Test.countDocuments({ seriesId: id });
    if (testCount > 0) {
      return NextResponse.json(
        {
          error: `This series still has ${testCount} test${testCount === 1 ? "" : "s"}. Delete them first, or just unpublish the series to hide it.`,
        },
        { status: 409 },
      );
    }

    const deleted = await Series.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Unknown series." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/series DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the series." }, { status: 500 });
  }
}
