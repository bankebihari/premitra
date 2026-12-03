import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Exam } from "@/models/Exam";
import { ExamPart } from "@/models/ExamPart";
import { ExamSubject } from "@/models/ExamSubject";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { examSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/exams/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown exam." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = examSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const updated = await Exam.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown exam." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "That slug is already used.", fields: { slug: "Already in use." } },
        { status: 409 },
      );
    }
    console.error("[admin/exams PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the exam." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/exams/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown exam." }, { status: 404 });
  }

  try {
    await dbConnect();

    const deleted = await Exam.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Unknown exam." }, { status: 404 });

    /*
      Parts and subjects belong to their exam and are meaningless without it,
      so they go with it. Questions are not touched: they carry a subject slug
      as a plain tag, and a student's past attempt must keep reading the same
      way after an admin tidies up the syllabus.
    */
    const [parts, subjects] = await Promise.all([
      ExamPart.deleteMany({ examId: id }),
      ExamSubject.deleteMany({ examId: id }),
    ]);

    revalidatePath("/", "layout");
    return NextResponse.json({
      ok: true,
      message: `Deleted ${deleted.name} with ${parts.deletedCount} part(s) and ${subjects.deletedCount} subject(s).`,
    });
  } catch (error) {
    console.error("[admin/exams DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the exam." }, { status: 500 });
  }
}
