"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Send, Shield, Trash2 } from "lucide-react";

type Comment = {
  id: string;
  parentId: string | null;
  body: string;
  deleted: boolean;
  byAdmin: boolean;
  author: string;
  isMine: boolean;
  createdAt: string;
};

/**
 * The doubts thread under one question.
 *
 * Collapsed until asked for: most students never open it, and loading a thread
 * for every question on a forty-question result page would be forty requests
 * nobody wanted.
 */
export function Discussion({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/discussion?questionId=${questionId}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Could not load the discussion.");
        return;
      }
      setComments(body.comments ?? []);
    } catch {
      setError("Could not load the discussion.");
    } finally {
      setLoading(false);
    }
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && comments.length === 0) await load();
  }

  async function post() {
    const body = draft.trim();
    if (body.length < 2) return;

    setPosting(true);
    setError(null);
    try {
      const res = await fetch("/api/discussion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, parentId: replyTo, body }),
      });
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(result.error ?? "Could not post that.");
        return;
      }

      setDraft("");
      setReplyTo(null);
      await load();
    } catch {
      setError("Could not post that. Check your connection.");
    } finally {
      setPosting(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this comment?")) return;
    await fetch(`/api/discussion?id=${id}`, { method: "DELETE" });
    await load();
  }

  const roots = comments.filter((c) => c.parentId === null);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={toggle}
        className="inline-flex items-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600 transition-colors hover:bg-ink-200"
      >
        <MessageCircle className="size-3.5" />
        {open
          ? "Hide discussion"
          : comments.length > 0
            ? `Discussion (${comments.length})`
            : "Ask about this question"}
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-ink-200 bg-ink-50 p-4">
          {error && <p className="mb-3 text-sm font-medium text-rose-600">{error}</p>}

          {loading ? (
            <p className="flex items-center gap-2 text-sm text-ink-400">
              <Loader2 className="size-4 animate-spin" />
              Loading
            </p>
          ) : roots.length === 0 ? (
            <p className="text-sm text-ink-500">
              No doubts raised yet. Ask the first one.
            </p>
          ) : (
            <ul className="space-y-4">
              {roots.map((c) => (
                <li key={c.id}>
                  <CommentBody comment={c} onRemove={remove} />

                  {repliesOf(c.id).length > 0 && (
                    <ul className="mt-3 space-y-3 border-l-2 border-ink-200 pl-4">
                      {repliesOf(c.id).map((r) => (
                        <li key={r.id}>
                          <CommentBody comment={r} onRemove={remove} />
                        </li>
                      ))}
                    </ul>
                  )}

                  {!c.deleted && (
                    <button
                      type="button"
                      onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
                      className="mt-2 text-xs font-semibold text-brand-700 hover:underline"
                    >
                      {replyTo === c.id ? "Cancel reply" : "Reply"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 border-t border-ink-200 pt-4">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
              maxLength={1500}
              placeholder={
                replyTo ? "Write your reply…" : "What is not clear about this question?"
              }
              className="w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
            <button
              type="button"
              onClick={post}
              disabled={posting || draft.trim().length < 2}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink-800 disabled:opacity-50"
            >
              {posting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              {replyTo ? "Post reply" : "Post"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CommentBody({
  comment,
  onRemove,
}: {
  comment: Comment;
  onRemove: (id: string) => void;
}) {
  if (comment.deleted) {
    return <p className="text-sm italic text-ink-400">This comment was removed.</p>;
  }

  return (
    <div>
      <p className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-ink-900">{comment.author}</span>
        {comment.byAdmin && (
          <span className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
            <Shield className="size-2.5" />
            PrepMitra
          </span>
        )}
        <span className="text-ink-400">
          {new Date(comment.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })}
        </span>
        {comment.isMine && (
          <button
            type="button"
            onClick={() => onRemove(comment.id)}
            className="ml-auto text-ink-400 hover:text-rose-600"
            aria-label="Remove my comment"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
        {comment.body}
      </p>
    </div>
  );
}
