/**
 * Turns a question-paper PDF into the same flat rows the CSV/Excel importer
 * produces, so everything downstream (validation, preview, commit) is shared.
 *
 * Only text-layer PDFs work. A scanned paper is a picture of text and yields
 * nothing without OCR, which is why an empty extraction is reported plainly
 * rather than as "no questions found".
 *
 * Many Indian exam PDFs are bilingual, with the English and Hindi forms of a
 * question stacked and the options written "English / हिंदी" on one line. The
 * options are therefore kept whole, and only the stem is split by script.
 */

const DEVANAGARI = /[ऀ-ॿ]/;

/** Page furniture that would otherwise be glued onto a question stem. */
const NOISE =
  /^(?:\d{1,3}|page\s*\d+|note:.*|.*scan the qr code.*|and watch the video\.?)$/i;

/** "Q1." / "Q 1)" / "1." at the start of a line. */
const QUESTION_START = /^Q\.?\s*(\d{1,3})\s*[.)]\s*(.*)$/i;
/** "(a) text" / "a) text" / "(A) text" */
const OPTION_START = /^\(?([a-dA-D])\)\s*(.*)$/;
/** "Ans. (b)" / "Answer: B" / "Ans - 2" sitting next to a question. */
const INLINE_ANSWER = /^(?:ans|answer|correct)\s*(?:answer)?\s*[.:\-]?\s*\(?([a-d1-4])\)?/i;
/** "12. (b)" / "12-b" / "12 b" inside a trailing answer table. */
const KEY_PAIR = /(\d{1,3})\s*[.):\-]?\s*\(?([a-dA-D])\)?/g;

const LETTERS = ["a", "b", "c", "d"] as const;

export type PdfExtraction = {
  rows: Record<string, unknown>[];
  questionsFound: number;
  answersFound: number;
  /** Set when nothing usable came out, with a reason worth showing a human. */
  fatal?: string;
};

function isHindi(line: string) {
  const letters = [...line].filter((c) => /\p{L}/u.test(c));
  if (letters.length === 0) return false;
  const dev = letters.filter((c) => DEVANAGARI.test(c)).length;
  return dev / letters.length > 0.3;
}

/**
 * Pulls a trailing answer key ("ANSWER KEY  1.(b) 2.(d) ...") off the end of
 * the document. Returns question number -> option letter.
 */
function parseAnswerKeyBlock(text: string): Map<number, string> {
  const found = new Map<number, string>();
  const marker = /answer\s*key|answers?\s*[:\-]/i.exec(text);
  if (!marker) return found;

  const tail = text.slice(marker.index);
  for (const m of tail.matchAll(KEY_PAIR)) {
    const n = Number(m[1]);
    const letter = m[2].toLowerCase();
    // A key lists each number once; later repeats are page numbers, not answers.
    if (!found.has(n) && n > 0 && n <= 500) found.set(n, letter);
  }
  return found;
}

/** Normalises "b" or "2" to the 1-based option number the importer expects. */
function toCorrectValue(raw: string | undefined): string {
  if (!raw) return "";
  const v = raw.trim().toLowerCase();
  const asLetter = LETTERS.indexOf(v as (typeof LETTERS)[number]);
  if (asLetter >= 0) return String(asLetter + 1);
  if (/^[1-4]$/.test(v)) return v;
  return "";
}

/**
 * Parses already-extracted text. Separated from the PDF decoding so it can be
 * exercised directly against a fixture.
 */
export function parseQuestionsFromText(
  text: string,
  defaults: { subject?: string } = {},
): PdfExtraction {
  const answerKey = parseAnswerKeyBlock(text);

  const lines = text
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0 && !NOISE.test(l));

  type Block = { number: number; lines: string[] };
  const blocks: Block[] = [];
  let current: Block | null = null;

  for (const line of lines) {
    const start = QUESTION_START.exec(line);
    // "1." also begins a sub-point inside a stem, so only treat it as a new
    // question when it is not a bare numbered list item mid-block.
    const looksLikeNewQuestion =
      start && (/^Q/i.test(line) || current === null || current.lines.length > 3);

    if (start && looksLikeNewQuestion) {
      if (current) blocks.push(current);
      current = { number: Number(start[1]), lines: start[2] ? [start[2]] : [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) blocks.push(current);

  if (blocks.length === 0) {
    return {
      rows: [],
      questionsFound: 0,
      answersFound: 0,
      fatal:
        "No questions were found in that PDF. It may be a scanned image rather " +
        "than text, which cannot be read without OCR. Try the CSV template instead.",
    };
  }

  const rows: Record<string, unknown>[] = [];
  let answersFound = 0;

  for (const block of blocks) {
    const stem: string[] = [];
    const options: Partial<Record<string, string>> = {};
    let inlineAnswer: string | undefined;
    let lastLetter: string | null = null;

    for (const line of block.lines) {
      const ans = INLINE_ANSWER.exec(line);
      if (ans) {
        inlineAnswer = ans[1];
        lastLetter = null;
        continue;
      }

      const opt = OPTION_START.exec(line);
      if (opt) {
        lastLetter = opt[1].toLowerCase();
        options[lastLetter] = opt[2].trim();
      } else if (lastLetter) {
        // A wrapped option line belongs to the option above it.
        options[lastLetter] = `${options[lastLetter] ?? ""} ${line}`.trim();
      } else {
        stem.push(line);
      }
    }

    const haveAll = LETTERS.every((l) => (options[l] ?? "").length > 0);
    if (!haveAll || stem.length === 0) continue;

    const english = stem.filter((l) => !isHindi(l)).join(" ").trim();
    const hindi = stem.filter((l) => isHindi(l)).join(" ").trim();

    const correct = toCorrectValue(inlineAnswer ?? answerKey.get(block.number));
    if (correct) answersFound += 1;

    rows.push({
      question: english || hindi,
      questionhi: english ? hindi : "",
      option1: options.a,
      option2: options.b,
      option3: options.c,
      option4: options.d,
      correct,
      explanation: "",
      subject: defaults.subject ?? "",
      difficulty: "MEDIUM",
    });
  }

  if (rows.length === 0) {
    return {
      rows: [],
      questionsFound: blocks.length,
      answersFound: 0,
      fatal:
        `Found ${blocks.length} question(s) in that PDF but could not read four ` +
        "options for any of them. Check the layout, or use the CSV template.",
    };
  }

  return { rows, questionsFound: rows.length, answersFound };
}

/** Extracts the text layer of a PDF and parses it into importer rows. */
export async function parseQuestionsFromPdf(
  buffer: Buffer,
  defaults: { subject?: string } = {},
): Promise<PdfExtraction> {
  // Imported lazily: the PDF stack is large, and most imports are CSV.
  const { extractText, getDocumentProxy } = await import("unpdf");

  let text: string;
  try {
    const doc = await getDocumentProxy(new Uint8Array(buffer));
    const result = await extractText(doc, { mergePages: true });
    text = Array.isArray(result.text) ? result.text.join("\n") : result.text;
  } catch (error) {
    console.error("[pdfQuestions] extraction failed:", error);
    return {
      rows: [],
      questionsFound: 0,
      answersFound: 0,
      fatal: "Could not read that PDF. It may be corrupt or password protected.",
    };
  }

  if (text.trim().length === 0) {
    return {
      rows: [],
      questionsFound: 0,
      answersFound: 0,
      fatal:
        "That PDF has no readable text — it is most likely a scan. Questions " +
        "cannot be extracted from images without OCR.",
    };
  }

  return parseQuestionsFromText(text, defaults);
}
