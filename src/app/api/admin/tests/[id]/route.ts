import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/mongodb";
import { Test } from "@/models/Test";
import { countUnansweredQuestions } from "@/lib/attempts";
import { Question } from "@/models/Question";
import { Attempt } from "@/models/Attempt";
import { guardAdminApi } from "@/lib/session";
import { notifySubscribers } from "@/lib/notifications";
import { fieldErrors } from "@/lib/validation";
import { testSchema } from "../route";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/tests/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown test." }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = testSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }

  try {
    await dbConnect();

    /*
      Questions imported from a paper with no answer key have a null
      correctIndex. Publishing with any of those still unmarked would put a
      test in front of students that cannot be scored, so it is refused here
      with a count of what is left to do.
    */
    if (parsed.data.isPublished === true) {
      const unmarked = await countUnansweredQuestions(id);
      if (unmarked > 0) {
        return NextResponse.json(
          {
            error:
              `${unmarked} question${unmarked === 1 ? "" : "s"} in this test ` +
              `still ${unmarked === 1 ? "has" : "have"} no correct answer marked. ` +
              "Mark them before publishing.",
            unansweredCount: unmarked,
          },
          { status: 422 },
        );
      }
    }

    // Read before the write, so "was it already published" is answerable.
    const before = await Test.findById(id).select("isPublished").lean();

    const updated = await Test.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
    if (!updated) return NextResponse.json({ error: "Unknown test." }, { status: 404 });

    /*
      A test going from draft to published is the one event students want to
      know about, and the only way they would otherwise find out is by
      checking the series page on the off chance. Failures are logged, never
      thrown: the test is published either way.
    */
    if (before && !before.isPublished && updated.isPublished) {
      try {
        await notifySubscribers(
          {
            title: `New test: ${updated.title}`,
            body: `${updated.questionCount} questions, ${updated.durationMinutes} minutes. It is unlocked for you now.`,
            href: `/test/${String(updated._id)}`,
            kind: "TEST",
          },
          updated.seriesId,
        );
      } catch (error) {
        console.error("[admin/tests] could not notify subscribers:", error);
      }
    }

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/tests PATCH] failed:", error);
    return NextResponse.json({ error: "Could not update the test." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/tests/[id]">) {
  const { response } = await guardAdminApi();
  if (response) return response;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown test." }, { status: 404 });
  }

  try {
    await dbConnect();

    /*
      If students have attempted this test, deleting it would destroy their
      score history. Unpublish instead — it disappears from the site but the
      results stay intact.
    */
    const attempts = await Attempt.countDocuments({ testId: id });
    if (attempts > 0) {
      await Test.findByIdAndUpdate(id, { $set: { isPublished: false } });
      revalidatePath("/", "layout");
      return NextResponse.json({
        ok: true,
        unpublishedInstead: true,
        message: `${attempts} student attempt${attempts === 1 ? " uses" : "s use"} this test, so it was unpublished rather than deleted.`,
      });
    }

    const questions = await Question.countDocuments({ testId: id });
    await Question.deleteMany({ testId: id });
    const deleted = await Test.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Unknown test." }, { status: 404 });

    revalidatePath("/", "layout");
    return NextResponse.json({
      ok: true,
      message:
        questions > 0
          ? `Test deleted, along with its ${questions} question${questions === 1 ? "" : "s"}.`
          : "Test deleted.",
    });
  } catch (error) {
    console.error("[admin/tests DELETE] failed:", error);
    return NextResponse.json({ error: "Could not delete the test." }, { status: 500 });
  }
}
