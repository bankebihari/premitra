"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, Loader2, NotebookPen } from "lucide-react";

/**
 * Save-for-revision and a private note, for one question.
 *
 * Both write optimistically: a student tapping save and scrolling on should
 * not sit watching a spinner, and the only cost of being wrong is a button
 * that flips back. The note saves on a pause in typing rather than on a
 * button, because a note nobody remembers to save is a note that is lost.
 */
const NOTE_SAVE_DELAY_MS = 900;

export function QuestionTools({
  questionId,
  initialSaved,
  initialNote,
}: {
  questionId: string;
  initialSaved: boolean;
  initialNote: string;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [note, setNote] = useState(initialNote);
  const [noteOpen, setNoteOpen] = useState(initialNote.length > 0);
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">("idle");

  // The note as it is on the server, so an unchanged box never posts.
  const lastSavedNote = useRef(initialNote);

  async function toggleBookmark() {
    if (savingBookmark) return;
    const next = !saved;
    setSaved(next);
    setSavingBookmark(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setSaved(!next);
      else setSaved(Boolean(body.saved));
    } catch {
      setSaved(!next);
    } finally {
      setSavingBookmark(false);
    }
  }

  useEffect(() => {
    if (note === lastSavedNote.current) return;

    const id = setTimeout(async () => {
      setNoteState("saving");
      try {
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId, body: note }),
        });
        if (res.ok) {
          lastSavedNote.current = note;
          setNoteState("saved");
        } else {
          setNoteState("idle");
        }
      } catch {
        setNoteState("idle");
      }
    }, NOTE_SAVE_DELAY_MS);

    return () => clearTimeout(id);
  }, [note, questionId]);

  return (
    <div className="mt-4 border-t border-ink-200 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleBookmark}
          aria-pressed={saved}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            saved
              ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
              : "bg-ink-100 text-ink-600 hover:bg-ink-200"
          }`}
        >
          {saved ? (
            <BookmarkCheck className="size-3.5" />
          ) : (
            <Bookmark className="size-3.5" />
          )}
          {saved ? "Saved for revision" : "Save for revision"}
        </button>

        <button
          type="button"
          onClick={() => setNoteOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600 transition-colors hover:bg-ink-200"
        >
          <NotebookPen className="size-3.5" />
          {noteOpen ? "Hide note" : note ? "Edit note" : "Add a note"}
        </button>

        {noteState === "saving" && (
          <span className="inline-flex items-center gap-1 text-xs text-ink-400">
            <Loader2 className="size-3 animate-spin" />
            Saving
          </span>
        )}
        {noteState === "saved" && (
          <span className="text-xs font-medium text-emerald-600">Note saved</span>
        )}
      </div>

      {noteOpen && (
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setNoteState("idle");
          }}
          rows={3}
          maxLength={2000}
          placeholder="Why did this one catch you out? Write it in your own words."
          className="mt-3 w-full rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />
      )}
    </div>
  );
}
