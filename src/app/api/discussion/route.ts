import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Discussion } from "@/models/Discussion";
import { Question } from "@/models/Question";
import { User } from "@/models/User";
import { Attempt } from "@/models/Attempt";

export const runtime = "nodejs";

const postSchema = z.object({
  questionId: z.string().min(1),
  parentId: z.string().nullable().optional(),
  body: z.string().trim().min(2, "Write a little more.").max(1500),
});

/**
 * Only someone who has already submitted an attempt containing this question
 * may read or write its thread.
 *
 * The thread quotes the question and gives away the answer, so it cannot be
 * open to anyone with the id. Admins see everything.
 */
async function maySee(userId: string, role: string | undefined, questionId: string) {
  if (role === "ADMIN") return true;

  const question = await Question.findById(questionId).select("testId").lean();
  if (!question) return false;

  const attempt = await Attempt.findOne({
    userId,
    status: "SUBMITTED",
    $or: [{ testId: question.testId }, { questionIds: question._id }],
  })
    .select("_id")
    .lean();

  return attempt !== null;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const questionId = new URL(request.url).searchParams.get("questionId") ?? "";
  if (!mongoose.Types.ObjectId.isValid(questionId)) {
    return NextResponse.json({ error: "Unknown question." }, { status: 404 });
  }

  try {
    await dbConnect();

    if (!(await maySee(session.user.id, session.user.role, questionId))) {
      return NextResponse.json(
        { error: "Finish the test to join its discussion." },
        { status: 403 },
      );
    }

    const rows = await Discussion.find({ questionId }).sort({ createdAt: 1 }).lean();

    const users = await User.find({ _id: { $in: rows.map((r) => r.userId) } })
      .select("name")
      .lean();
    const nameById = new Map(users.map((u) => [String(u._id), u.name]));

    return NextResponse.json({
      comments: rows.map((r) => ({
        id: String(r._id),
        parentId: r.parentId ? String(r.parentId) : null,
        // A removed comment keeps its place in the thread but loses its text.
        body: r.deletedAt ? "" : r.body,
        deleted: r.deletedAt !== null,
        byAdmin: r.byAdmin,
        author: nameById.get(String(r.userId)) ?? "A student",
        isMine: String(r.userId) === session.user!.id,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("[discussion GET] failed:", error);
    return NextResponse.json({ error: "Could not load the discussion." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = postSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Could not post that." },
      { status: 422 },
    );
  }

  const { questionId, parentId, body } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(questionId)) {
    return NextResponse.json({ error: "Unknown question." }, { status: 404 });
  }

  try {
    await dbConnect();

    if (!(await maySee(session.user.id, session.user.role, questionId))) {
      return NextResponse.json(
        { error: "Finish the test to join its discussion." },
        { status: 403 },
      );
    }

    const question = await Question.findById(questionId).select("testId").lean();
    if (!question) return NextResponse.json({ error: "Unknown question." }, { status: 404 });

    /*
      A reply must hang off a real top-level comment on this same question.
      Without the check, a crafted parentId could graft a reply onto a thread
      the author cannot see.
    */
    let parent: mongoose.Types.ObjectId | null = null;
    if (parentId && mongoose.Types.ObjectId.isValid(parentId)) {
      const found = await Discussion.findOne({
        _id: parentId,
        questionId,
        parentId: null,
      })
        .select("_id")
        .lean();
      if (!found) return NextResponse.json({ error: "Unknown comment." }, { status: 404 });
      parent = found._id;
    }

    const created = await Discussion.create({
      questionId,
      testId: question.testId,
      userId: session.user.id,
      parentId: parent,
      body,
      byAdmin: session.user.role === "ADMIN",
    });

    return NextResponse.json({ ok: true, id: String(created._id) }, { status: 201 });
  } catch (error) {
    console.error("[discussion POST] failed:", error);
    return NextResponse.json({ error: "Could not post that." }, { status: 500 });
  }
}

/** Removes a comment: the author's own, or anything if an admin. */
export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Unknown comment." }, { status: 404 });
  }

  try {
    await dbConnect();

    const scope =
      session.user.role === "ADMIN" ? { _id: id } : { _id: id, userId: session.user.id };

    const updated = await Discussion.findOneAndUpdate(scope, {
      $set: { deletedAt: new Date(), body: "" },
    });

    if (!updated) return NextResponse.json({ error: "Unknown comment." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[discussion DELETE] failed:", error);
    return NextResponse.json({ error: "Could not remove that." }, { status: 500 });
  }
}
