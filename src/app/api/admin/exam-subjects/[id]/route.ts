import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { ExamSubject } from "@/models/ExamSubject";
import { Question } from "@/models/Question";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { examSubjectSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/exam-subjects/[id]">,
) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown subject." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = examSubjectSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();

    const current = await ExamSubject.findById(id).select("slug").lean();
    if (!current) return NextResponse.json({ error: "Unknown subject." }, { status: 404 });

    /*
      Questions store the subject slug as a plain tag. Renaming the slug would
      silently orphan every question tagged with the old one and break the
      subject-wise report, so the questions are re-tagged in the same request.
    */
    const newSlug = parsed.data.slug;
    let retagged = 0;
    if (newSlug && newSlug !== current.slug) {
      const result = await Question.updateMany(
        { subject: current.slug },
        { $set: { subject: newSlug } },
      );
      retagged = result.modifiedCount;
    }

    await ExamSubject.findByIdAndUpdate(id, { $set: parsed.data });

    revalidatePath("/", "layout");
    return NextResponse.json({
      ok: true,
      ...(retagged > 0
        ? {
            message: `${retagged} question${retagged === 1 ? " was" : "s were"} re-tagged to the new slug.`,
          }
        : {}),
    });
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
    console.error("[admin/exam-subjects PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the subject." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: RouteContext<"/api/admin/exam-subjects/[id]">,
) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown subject." }, { status: 404 });
  }

  try {
    await dbConnect();

    const subject = await ExamSubject.findById(id).select("slug name").lean();
    if (!subject) return NextResponse.json({ error: "Unknown subject." }, { status: 404 });

    // Warn rather than cascade: deleting the questions would destroy content.
    const tagged = await Question.countDocuments({ subject: subject.slug });

    await ExamSubject.findByIdAndDelete(id);
    revalidatePath("/", "layout");

    return NextResponse.json({
      ok: true,
      ...(tagged > 0
        ? {
            message: `${tagged} question${tagged === 1 ? " is" : "s are"} still tagged "${subject.slug}". They were kept, but will show as untagged in reports.`,
          }
        : {}),
    });
  } catch (error) {
    console.error("[admin/exam-subjects DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the subject." }, { status: 500 });
  }
}
