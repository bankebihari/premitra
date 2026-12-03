"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileUp, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Banner, Toggle } from "./FormControls";

type Preview = {
  totalRows: number;
  validCount: number;
  errorCount: number;
  warnings?: string[];
  hindiLooksBroken?: boolean;
  sample: { text: string; options: string[]; correctIndex: number; subject: string }[];
  errors: { row: number; message: string }[];
};

export function ImportDialog({
  testId,
  testTitle,
  existingCount,
  onClose,
  onImported,
}: {
  testId: string;
  testTitle: string;
  existingCount: number;
  onClose: () => void;
  onImported: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [replace, setReplace] = useState(false);
  /*
    Scrambled Hindi defaults to being left out: a student reading nonsense is
    worse served than one reading the English only, and the admin can turn it
    back on if they would rather keep it and clean it up later.
  */
  const [dropHindi, setDropHindi] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ imported: number; skipped: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function send(mode: "preview" | "commit") {
    if (!file) return;
    setBusy(true);
    setError(null);

    const fd = new FormData();
    fd.set("testId", testId);
    fd.set("mode", mode);
    fd.set("replace", String(replace));
    fd.set("dropHindi", String(dropHindi));
    fd.set("file", file);

    const res = await fetch("/api/admin/questions/import", { method: "POST", body: fd });
    const body = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      setError(body.error ?? "Import failed.");
      return;
    }

    if (mode === "preview") {
      setPreview(body);
    } else {
      setDone({ imported: body.imported, skipped: body.skipped });
      onImported();
    }
  }

  function pickFile(f: File | null) {
    setFile(f);
    setPreview(null);
    setDone(null);
    setError(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm sm:p-8">
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-ink-200 bg-white shadow-lift">
        <div className="flex items-start justify-between gap-4 border-b border-ink-200 px-6 py-5">
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink-900">
              Bulk import questions
            </h2>
            <p className="mt-0.5 text-sm text-ink-500">
              Into <strong className="font-semibold text-ink-700">{testTitle}</strong> ·
              currently {existingCount} question{existingCount === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-ink-400 hover:bg-ink-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          {error && <Banner tone="error">{error}</Banner>}

          {done ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto size-8 text-emerald-600" />
              <p className="mt-3 font-display text-lg font-bold text-ink-900">
                Imported {done.imported} question{done.imported === 1 ? "" : "s"}
              </p>
              {done.skipped > 0 && (
                <p className="mt-1 text-sm text-ink-600">
                  {done.skipped} row{done.skipped === 1 ? " was" : "s were"} skipped
                  because of errors.
                </p>
              )}
              <Button size="lg" className="mt-5" onClick={onClose}>
                Done
              </Button>
            </div>
          ) : (
            <>
              {/* Step 1 — template */}
              <div className="rounded-2xl border border-ink-200 bg-ink-50 p-5">
                <p className="text-sm font-semibold text-ink-800">
                  1. Start from the template
                </p>
                <p className="mt-1 text-sm text-ink-500">
                  It has the right column names and two worked examples. Column
                  headings are matched loosely, so &ldquo;Option A&rdquo; or
                  &ldquo;Answer&rdquo; work too.
                </p>
                <a
                  href="/api/admin/questions/import"
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
                >
                  <Download className="size-4" />
                  Download CSV template
                </a>
              </div>

              {/* Step 2 — file */}
              <div>
                <p className="text-sm font-semibold text-ink-800">2. Upload your file</p>
                <input
                  ref={inputRef}
                  id="importFile"
                  type="file"
                  accept=".csv,.xlsx,.xlsm,.txt,.pdf"
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />
                {file ? (
                  <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3">
                    <FileUp className="size-5 shrink-0 text-brand-600" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">
                        {file.name}
                      </p>
                      <p className="text-xs text-ink-500">
                        {(file.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (inputRef.current) inputRef.current.value = "";
                        pickFile(null);
                      }}
                      className="grid size-8 place-items-center rounded-lg text-ink-400 hover:bg-white"
                      aria-label="Remove file"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="importFile"
                    className="mt-1.5 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-ink-300 bg-white px-4 py-8 text-center hover:border-brand-400 hover:bg-brand-50/40"
                  >
                    <FileUp className="size-5 text-ink-400" />
                    <span className="text-sm font-semibold text-ink-700">
                      Choose a CSV, Excel or PDF file
                    </span>
                    <span className="text-xs text-ink-400">.csv, .xlsx or .pdf · up to 5 MB</span>
                  </label>
                )}
              </div>

              {/* Step 3 — preview */}
              {preview && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <Stat label="Rows read" value={preview.totalRows} />
                    <Stat label="Valid" value={preview.validCount} tone="good" />
                    <Stat
                      label="With errors"
                      value={preview.errorCount}
                      tone={preview.errorCount > 0 ? "bad" : undefined}
                    />
                  </div>

                  {preview.sample.length > 0 && (
                    <div className="rounded-2xl border border-ink-200">
                      <p className="border-b border-ink-200 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-ink-400">
                        First few, as they will be saved
                      </p>
                      <ul className="divide-y divide-ink-200">
                        {preview.sample.map((q, i) => (
                          <li key={i} className="px-4 py-3">
                            <p className="text-sm font-semibold text-ink-900">{q.text}</p>
                            <p className="mt-1 text-xs text-ink-500">
                              Correct:{" "}
                              <span className="font-semibold text-emerald-700">
                                {q.options[q.correctIndex]}
                              </span>
                              {q.subject && ` · ${q.subject}`}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {preview.errors.length > 0 && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50">
                      <p className="flex items-center gap-2 border-b border-rose-200 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-rose-700">
                        <AlertTriangle className="size-3.5" />
                        Rows that will be skipped
                      </p>
                      <ul className="max-h-48 divide-y divide-rose-100 overflow-y-auto">
                        {preview.errors.map((e, i) => (
                          <li key={i} className="px-4 py-2 text-sm text-rose-700">
                            <span className="font-bold">Row {e.row}:</span> {e.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {preview.hindiLooksBroken && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                      <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
                        <AlertTriangle className="size-4" />
                        The Hindi in this PDF cannot be read
                      </p>
                      <p className="mt-1.5 text-sm text-amber-800">
                        Its text layer is mis-encoded, so Hindi words come out
                        scrambled — &ldquo;22 िनिरी&rdquo; where the paper reads
                        &ldquo;22 जनवरी&rdquo;. This cannot be repaired during import:
                        several letters collapse onto the same wrong one, so the
                        originals are gone. The English is unaffected. To get the
                        Hindi, re-export the paper with a Unicode font.
                      </p>
                      <div className="mt-3">
                        <Toggle
                          label="Leave the Hindi out"
                          description="On: only the English is imported. Off: the scrambled Hindi is stored as it is, and students will see it."
                          checked={dropHindi}
                          onChange={setDropHindi}
                        />
                      </div>
                    </div>
                  )}

                  {existingCount > 0 && (
                    <Toggle
                      label={`Replace the ${existingCount} existing question${existingCount === 1 ? "" : "s"}`}
                      description="Off: new questions are added after the existing ones. On: existing ones are deleted first — this cannot be undone."
                      checked={replace}
                      onChange={setReplace}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {!done && (
          <div className="flex gap-3 border-t border-ink-200 px-6 py-5">
            <Button
              type="button"
              variant="white"
              size="lg"
              className="flex-1 border border-ink-200"
              onClick={onClose}
            >
              Cancel
            </Button>
            {preview ? (
              <Button
                type="button"
                size="lg"
                className="flex-1"
                disabled={busy || preview.validCount === 0}
                onClick={() => send("commit")}
              >
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? "Importing…" : `Import ${preview.validCount} question${preview.validCount === 1 ? "" : "s"}`}
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                className="flex-1"
                disabled={busy || !file}
                onClick={() => send("preview")}
              >
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? "Checking…" : "Check the file"}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "good" | "bad";
}) {
  const color =
    tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-rose-700" : "text-ink-900";
  return (
    <div className="rounded-xl border border-ink-200 bg-white p-4 text-center">
      <p className={`font-display text-2xl font-extrabold ${color}`}>{value}</p>
      <p className="mt-0.5 text-xs font-medium text-ink-500">{label}</p>
    </div>
  );
}
