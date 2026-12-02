import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Question } from "@/models/Question";
import { guardAdminApi } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import { questionSchema, syncQuestionCount } from "../route";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/questions/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown question." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = questionSchema.omit({ testId: true }).partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();
    const existing = await Question.findById(id);
    if (!existing) return NextResponse.json({ error: "Unknown question." }, { status: 404 });

    const options = parsed.data.options ?? existing.options;
    const correctIndex = parsed.data.correctIndex ?? existing.correctIndex;

    /*
      Shrinking the option list can strand correctIndex past the end. A null
      index is a question imported without an answer key and is left alone
      here: it is marked later, and its test cannot be published until it is.
    */
    if (correctIndex !== null && correctIndex !== undefined && correctIndex >= options.length) {
      return NextResponse.json(
        {
          error: "The correct answer must be one of the options.",
          fields: { correctIndex: "Pick one of the options above." },
        },
        { status: 422 },
      );
    }

    await Question.updateOne({ _id: id }, { $set: parsed.data });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/questions PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the question." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/questions/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown question." }, { status: 404 });
  }

  try {
    await dbConnect();
    const deleted = await Question.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Unknown question." }, { status: 404 });

    const count = await syncQuestionCount(deleted.testId);
    return NextResponse.json({ ok: true, questionCount: count });
  } catch (error) {
    console.error("[admin/questions DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the question." }, { status: 500 });
  }
}
