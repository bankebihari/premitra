"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard can be blocked; the value is visible on screen regardless. */
    }
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-400">{label}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-xl bg-white px-4 py-3 font-mono text-sm font-semibold text-ink-900 ring-1 ring-inset ring-ink-200">
          {value}
        </code>
        <button
          type="button"
          onClick={copy}
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-ink-200 bg-white text-ink-500 transition-colors hover:bg-ink-50 hover:text-ink-800"
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
        </button>
      </div>
    </div>
  );
}
