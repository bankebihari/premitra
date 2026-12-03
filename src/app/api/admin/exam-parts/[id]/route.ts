import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { ExamPart } from "@/models/ExamPart";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { clearOtherCores, examPartSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/exam-parts/[id]">,
) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown part." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = examPartSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const updated = await ExamPart.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown part." }, { status: 404 });

    if (updated.isCore) await clearOtherCores(String(updated.examId), id);

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        {
          error: "That slug is already used in this exam.",
          fields: { slug: "Already in use." },
        },
        { status: 409 },
      );
    }
    console.error("[admin/exam-parts PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the part." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: RouteContext<"/api/admin/exam-parts/[id]">,
) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown part." }, { status: 404 });
  }

  try {
    await dbConnect();
    const deleted = await ExamPart.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Unknown part." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/exam-parts DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the part." }, { status: 500 });
  }
}
