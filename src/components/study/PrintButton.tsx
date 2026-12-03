"use client";

import { Printer } from "lucide-react";

/**
 * Saves the result as a PDF through the browser's own print dialog.
 *
 * No PDF library. Every browser can already turn a page into a PDF, and the
 * print stylesheet in globals.css strips the navigation and the buttons, so
 * what comes out is the paper, the answers and the explanations. A generated
 * PDF would be another dependency producing a worse copy of this.
 */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex h-12 items-center gap-2 rounded-full border border-ink-200 bg-white px-6 text-base font-semibold text-ink-900 shadow-soft transition-colors hover:bg-ink-50"
    >
      <Printer className="size-4" />
      Save as PDF
    </button>
  );
}
