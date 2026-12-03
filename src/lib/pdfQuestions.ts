/**
 * Turns a question-paper PDF into the same flat rows the CSV/Excel importer
 * produces, so everything downstream (validation, preview, commit) is shared.
 *
 * Only text-layer PDFs work. A scanned paper is a picture of text and yields
 * nothing without OCR, which is why an empty extraction is reported plainly
 * rather than as "no questions found".
 *
 * Real papers are not one layout but several. Options arrive as "A.", "(a)",
 * "a)" or "1.", sometimes four to a line; the answers may sit beside each
 * question, in a key table at the back, or only inside a worked solution; and
 * every page carries a running header that would otherwise be glued onto
 * whatever line it lands next to. All of that is handled here rather than
 * asked of the person uploading the file.
 *
 * Many Indian exam PDFs are bilingual, with the English and Hindi forms of a
 * question stacked and the options written "English / हिंदी" on one line. The
 * options are therefore kept whole, and only the stem is split by script.
 */

const DEVANAGARI = /[ऀ-ॿ]/;

/** Page furniture that would otherwise be glued onto a question stem. */
const NOISE =
  /^(?:\d{1,3}|page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|note:.*|.*scan the qr code.*|and watch the video\.?)$/i;

/** "Q1." / "Q 1)" / "1." / "Q1" at the start of a line. */
const QUESTION_START = /^(Q(?:ues(?:tion)?)?)?\.?\s*(\d{1,3})\s*[.)\]:-]\s*(.*)$/i;
/** "Q1 Which…" — a Q prefix is explicit enough to not need punctuation. */
const QUESTION_START_BARE = /^(Q(?:ues(?:tion)?)?)\.?\s*(\d{1,3})\s+(\S.*)$/i;

/**
 * "(a) text" / "a) text" / "A. text" / "(1) text" / "1. text".
 *
 * The separator is required: without it every stem beginning with a capital
 * letter reads as an option. The original pattern demanded a closing bracket,
 * which quietly rejected the "A. Harappa" style that most typeset papers use.
 */
const OPTION_START = /^\(?([a-dA-D])[.):\]]\s*(.*)$/;
const OPTION_START_NUMERIC = /^\(?([1-4])[.):\]]\s*(.*)$/;

/** Every option marker inside a line, for papers that run them together. */
const INLINE_OPTION_MARKERS = /(?:^|[\s|•])\(?([a-dA-D1-4])[.):\]]\s+/g;

/** "Ans. (b)" / "Answer: B" / "Ans - 2" sitting next to a question. */
const INLINE_ANSWER =
  /^(?:ans|answer|correct\s*(?:answer|option|ans)?)\s*[.:\-–]?\s*\(?([a-dA-D1-4])\)?\s*[.)]?\s*$/i;
/** The same, but with the answer text trailing it: "Ans. (b) Patna". */
const INLINE_ANSWER_LOOSE =
  /^(?:ans|answer|correct\s*(?:answer|option|ans)?)\s*[.:\-–]?\s*\(?([a-dA-D1-4])[).\]]/i;
/** "12. (b)" / "12-b" / "12 b" inside a trailing answer table. */
const KEY_PAIR = /(\d{1,3})\s*[.):\-]?\s*\(?([a-dA-D1-4])\)?(?![\w])/g;

/** "SECTION B – ANSWER KEY", "Answers", "Answer key:" on a line of its own. */
const KEY_HEADING =
  /^(?:section\s*[a-z]\s*[–—:.\-]\s*)?(?:(answer\s*keys?)|answers?|keys?)\b\s*[:–—.\-]?\s*(.*)$/i;
/** "SECTION C – EXPLANATIONS", "Solutions", "Detailed solutions". */
const EXPLANATION_HEADING =
  /^(?:section\s*[a-z]\s*[–—:.\-]\s*)?(?:explanations?|solutions?|detailed\s+(?:solutions?|explanations?)|answers?\s*with\s*explanations?)\s*[:–—.\-]?\s*$/i;

const LETTERS = ["a", "b", "c", "d"] as const;

export type PdfExtraction = {
  rows: Record<string, unknown>[];
  questionsFound: number;
  answersFound: number;
  /** Set when nothing usable came out, with a reason worth showing a human. */
  fatal?: string;
  /** The PDF's Hindi came out scrambled and cannot be repaired. */
  hindiLooksBroken?: boolean;
};

/** How much of a line's lettering is Devanagari, ignoring digits and marks. */
function devanagariShare(line: string) {
  const letters = [...line].filter((c) => /\p{L}/u.test(c));
  if (letters.length === 0) return null;
  return letters.filter((c) => DEVANAGARI.test(c)).length / letters.length;
}

/**
 * Separates the English and Hindi halves of a stem, keeping line order.
 *
 * A bilingual paper does not always alternate neatly. A line like
 * "1. Socialist (समाजवादी) 2. Secular (पंथनिरपेक्ष)" belongs to both versions
 * of the question, and sending it to whichever script happens to win the
 * character count tears the list in half: the English reader loses items 1
 * and 2, the Hindi reader loses 3 and 4. Such a line is kept by both.
 */
function splitStemByScript(stem: string[]) {
  const english: string[] = [];
  const hindi: string[] = [];

  for (const line of stem) {
    const share = devanagariShare(line);
    if (share === null || (share > 0.15 && share < 0.6)) {
      english.push(line);
      hindi.push(line);
    } else if (share >= 0.6) {
      hindi.push(line);
    } else {
      english.push(line);
    }
  }

  const en = english.join(" ").trim();
  const hi = hindi.join(" ").trim();
  // A paper written entirely in mixed lines would otherwise store the same
  // text twice and show it twice on the page.
  return { english: en, hindi: hi === en ? "" : hi };
}

/**
 * Splits "22 January 1947 / 22 जनवरी 1947" into its two halves.
 *
 * Returns null unless one side is plainly English and the other plainly
 * Hindi, so an option that merely contains a slash is left alone.
 */
function splitBilingualOption(text: string): [string, string] | null {
  const parts = text.split(/\s+[/|]\s+/);
  if (parts.length < 2) return null;

  for (let i = 1; i < parts.length; i += 1) {
    const left = parts.slice(0, i).join(" / ").trim();
    const right = parts.slice(i).join(" / ").trim();
    if (left && right && !DEVANAGARI.test(left) && DEVANAGARI.test(right)) {
      return [left, right];
    }
  }
  return null;
}

/** A vowel sign, which in real Devanagari always hangs off a consonant. */
const VOWEL_SIGN = /[ा-ौॢॣ]/;
/** Consonants, plus the nukta and virama that may sit between one and a sign. */
const CONSONANT = /[क-हक़-य़़्]/;

/**
 * Counts vowel signs that cannot belong where they are.
 *
 * Some exam PDFs carry a font whose character map is wrong, and their Hindi
 * extracts as "22 िनिरी 1947" where the paper reads "22 जनवरी 1947". It is
 * worth detecting because it cannot be repaired: ज, व and ख all collapse onto
 * the same wrong character, so the original letters are simply gone. The
 * giveaway is a matra attached to a space, a digit or another matra.
 */
export function countStrayVowelSigns(text: string) {
  const chars = [...text];
  let total = 0;
  let stray = 0;

  for (let i = 0; i < chars.length; i += 1) {
    if (!VOWEL_SIGN.test(chars[i])) continue;
    total += 1;
    if (!CONSONANT.test(chars[i - 1] ?? "")) stray += 1;
  }

  return { total, stray };
}

/** Normalises "b", "B" or "2" to the 1-based option number the importer wants. */
function toCorrectValue(raw: string | undefined): string {
  if (!raw) return "";
  const v = raw.trim().toLowerCase();
  const asLetter = LETTERS.indexOf(v as (typeof LETTERS)[number]);
  if (asLetter >= 0) return String(asLetter + 1);
  if (/^[1-4]$/.test(v)) return v;
  return "";
}

function matchQuestionStart(line: string) {
  const m = QUESTION_START.exec(line) ?? QUESTION_START_BARE.exec(line);
  if (!m) return null;
  return { hasQ: Boolean(m[1]), number: Number(m[2]), rest: (m[3] ?? "").trim() };
}

/**
 * Drops the running header or footer that repeats on every page.
 *
 * Page furniture lands between a question's last option and the next
 * question, so left in place it is silently appended to an answer — the kind
 * of error nobody spots until a student reads "Liver BPSC CCE | Day 1 Page 2"
 * as an option. Anything that looks like a question or an option is never
 * dropped, however often it repeats.
 */
function stripRunningHeaders(lines: string[]): string[] {
  const key = (l: string) =>
    l
      .replace(/\s*(?:page\s*)?\d{1,4}(?:\s*(?:of|\/)\s*\d{1,4})?\s*$/i, "")
      .trim()
      .toLowerCase();

  const counts = new Map<string, number>();
  for (const line of lines) {
    if (line.length > 120) continue;
    counts.set(key(line), (counts.get(key(line)) ?? 0) + 1);
  }

  return lines.filter((line) => {
    if (line.length > 120) return true;
    if (matchQuestionStart(line) || OPTION_START.test(line)) return true;
    const k = key(line);
    if (k.length < 8) return true;
    return (counts.get(k) ?? 0) < 3;
  });
}

/**
 * Splits the document into the questions, the answer key and the worked
 * solutions. A paper that carries none of those headings is all questions,
 * which is what the earlier parser assumed of every file.
 */
function splitSections(lines: string[]) {
  const questions: string[] = [];
  const keyLines: string[] = [];
  const explanations: string[] = [];

  let region = questions;
  let sawKeyHeading = false;

  for (const line of lines) {
    if (EXPLANATION_HEADING.test(line)) {
      region = explanations;
      continue;
    }

    // A key heading often carries the first few pairs on the same line.
    const keyHead = region === explanations ? null : asKeyHeading(line);
    if (keyHead !== null && !matchQuestionStart(line)) {
      region = keyLines;
      sawKeyHeading = true;
      if (keyHead) keyLines.push(keyHead);
      continue;
    }

    region.push(line);
  }

  return { questions, keyLines, explanations, sawKeyHeading };
}

/**
 * Decides whether a line opens the answer-key section, returning whatever
 * pairs it already carries.
 *
 * "Answer: 2" sitting under a question says much the same words as the
 * heading "ANSWERS" but means something quite different, and reading it as a
 * heading throws away every answer in the paper. A heading either names
 * itself a key, stands alone, or is followed by a run of pairs.
 */
function asKeyHeading(line: string): string | null {
  if (INLINE_ANSWER.test(line) || INLINE_ANSWER_LOOSE.test(line)) return null;

  const m = KEY_HEADING.exec(line);
  if (!m) return null;

  const rest = (m[2] ?? "").trim();
  if (m[1] || rest.length === 0) return rest;
  return [...rest.matchAll(KEY_PAIR)].length >= 3 ? rest : null;
}

/** Reads "1 C Lothal" / "1.(b)" / "1-b" rows into question number -> letter. */
function parseAnswerKey(text: string): Map<number, string> {
  const found = new Map<number, string>();
  for (const m of text.matchAll(KEY_PAIR)) {
    const n = Number(m[1]);
    // A key lists each number once; later repeats are page numbers, not answers.
    if (!found.has(n) && n > 0 && n <= 500) found.set(n, m[2].toLowerCase());
  }
  return found;
}

/**
 * Reads the worked-solutions section: "Q1. C. Lothal" followed by the prose.
 *
 * Worth the effort because an explanation is the one field an admin cannot
 * reasonably retype for forty questions, and the paper already has it.
 */
function parseExplanations(lines: string[]) {
  const out = new Map<number, { letter?: string; text: string }>();

  let number: number | null = null;
  let letter: string | undefined;
  let body: string[] = [];

  const flush = () => {
    if (number === null) return;
    const text = body.join(" ").trim();
    if (letter || text) out.set(number, { letter, text });
  };

  for (const line of lines) {
    const start = matchQuestionStart(line);
    if (start) {
      flush();
      number = start.number;
      letter = undefined;
      body = [];

      // "Q1. C. Lothal" — the restated answer, not the explanation itself.
      const head = start.rest ? OPTION_START.exec(start.rest) : null;
      if (head) letter = head[1].toLowerCase();
      else if (start.rest) body.push(start.rest);
      continue;
    }

    if (number === null) continue;

    if (letter === undefined && body.length === 0) {
      const head = OPTION_START.exec(line);
      if (head) {
        letter = head[1].toLowerCase();
        continue;
      }
    }
    body.push(line);
  }
  flush();

  return out;
}

/**
 * Splits "A. Harappa B. Mohenjo-daro C. Lothal D. Kalibangan" into its parts.
 *
 * Only acts on a run of at least three markers in ascending order, so a stem
 * that happens to contain "A." mid-sentence is left alone.
 */
function splitInlineOptions(line: string) {
  const marks: { letter: string; from: number; to: number }[] = [];
  INLINE_OPTION_MARKERS.lastIndex = 0;
  for (const m of line.matchAll(INLINE_OPTION_MARKERS)) {
    const raw = m[1].toLowerCase();
    const letter = /[1-4]/.test(raw) ? LETTERS[Number(raw) - 1] : raw;
    const at = m.index ?? 0;
    marks.push({
      letter,
      from: at + (/^[\s|•]/.test(m[0]) ? 1 : 0),
      to: at + m[0].length,
    });
  }

  const run: typeof marks = [];
  for (const mark of marks) {
    const expected = LETTERS[run.length];
    if (mark.letter === expected) run.push(mark);
    else break;
  }
  if (run.length < 3) return null;

  const prefix = line.slice(0, run[0].from).trim();
  const parts = run.map((mark, i) => ({
    letter: mark.letter,
    text: line.slice(mark.to, run[i + 1]?.from ?? line.length).trim(),
  }));

  if (parts.some((p) => p.text.length === 0)) return null;
  return { prefix, parts };
}

type Block = { number: number; lines: string[] };

/**
 * Groups the question section into one block per question.
 *
 * The hard part is that a bare "2." is ambiguous: it is the next question in
 * one paper and the second option — or the second item of a list inside a
 * stem — in another. Two things settle it. A paper that writes "Q1." writes
 * "Q2." as well, so once any question carries the prefix, a bare number never
 * starts one. Failing that, a question is only over once its options have
 * been seen, so a number appearing before them is part of the stem.
 */
function toBlocks(lines: string[]): Block[] {
  const starts = lines.map(matchQuestionStart);
  const prefixed = starts.some((s) => s?.hasQ);

  const blocks: Block[] = [];
  let current: Block | null = null;
  let sawOption = false;

  lines.forEach((line, i) => {
    const start = starts[i];
    const isNew =
      start !== null &&
      (current === null ||
        (prefixed ? start.hasQ : sawOption && start.number > current.number));

    if (start && isNew) {
      if (current) blocks.push(current);
      current = { number: start.number, lines: start.rest ? [start.rest] : [] };
      sawOption = start.rest ? Boolean(splitInlineOptions(start.rest)) : false;
      return;
    }

    if (!current) return;
    current.lines.push(line);
    if (OPTION_START.test(line) || splitInlineOptions(line)) sawOption = true;
  });
  if (current) blocks.push(current);

  return blocks;
}

/** Pulls the stem, the four options and any adjacent answer out of one block. */
function readBlock(block: Block, numeric: boolean) {
  const stem: string[] = [];
  const options: Partial<Record<string, string>> = {};
  let inlineAnswer: string | undefined;
  let lastLetter: string | null = null;

  const take = (letter: string, text: string) => {
    lastLetter = letter;
    options[letter] = text;
  };

  for (const line of block.lines) {
    const exact = INLINE_ANSWER.exec(line) ?? INLINE_ANSWER_LOOSE.exec(line);
    if (exact) {
      inlineAnswer = exact[1];
      lastLetter = null;
      continue;
    }

    const inline = splitInlineOptions(line);
    if (inline) {
      if (inline.prefix) {
        if (lastLetter) options[lastLetter] = `${options[lastLetter] ?? ""} ${inline.prefix}`.trim();
        else stem.push(inline.prefix);
      }
      for (const part of inline.parts) take(part.letter, part.text);
      continue;
    }

    const opt = OPTION_START.exec(line);
    if (opt) {
      take(opt[1].toLowerCase(), opt[2].trim());
      continue;
    }

    if (numeric) {
      const num = OPTION_START_NUMERIC.exec(line);
      // Numbered options are accepted only in order, so an enumerated list
      // inside a stem cannot pass itself off as the answer choices.
      if (num && LETTERS[Number(num[1]) - 1] === LETTERS[Object.keys(options).length]) {
        take(LETTERS[Number(num[1]) - 1], num[2].trim());
        continue;
      }
    }

    if (lastLetter) {
      // A wrapped option line belongs to the option above it.
      options[lastLetter] = `${options[lastLetter] ?? ""} ${line}`.trim();
    } else {
      stem.push(line);
    }
  }

  return { stem, options, inlineAnswer };
}

/**
 * Parses already-extracted text. Separated from the PDF decoding so it can be
 * exercised directly against a fixture.
 */
export function parseQuestionsFromText(
  text: string,
  defaults: { subject?: string } = {},
): PdfExtraction {
  const cleaned = stripRunningHeaders(
    text
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter((l) => l.length > 0 && !NOISE.test(l)),
  );

  const { questions, keyLines, explanations, sawKeyHeading } = splitSections(cleaned);

  /*
    Without a heading the key may still be sitting at the foot of the paper,
    so fall back to scanning the whole document for it rather than losing
    every answer.
  */
  const answerKey = parseAnswerKey(
    sawKeyHeading ? keyLines.join("\n") : afterAnswerMarker(cleaned.join("\n")),
  );
  const explained = parseExplanations(explanations);

  const blocks = toBlocks(questions);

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
    let read = readBlock(block, false);

    // Letters first, numbers only as a fallback: trying both at once lets a
    // numbered list inside a stem overwrite a perfectly good option.
    if (!LETTERS.every((l) => (read.options[l] ?? "").length > 0)) {
      const retry = readBlock(block, true);
      if (LETTERS.every((l) => (retry.options[l] ?? "").length > 0)) read = retry;
    }

    const { stem, options, inlineAnswer } = read;
    if (!LETTERS.every((l) => (options[l] ?? "").length > 0) || stem.length === 0) continue;

    const { english, hindi } = splitStemByScript(stem);

    const solution = explained.get(block.number);
    const correct = toCorrectValue(
      inlineAnswer ?? answerKey.get(block.number) ?? solution?.letter,
    );
    if (correct) answersFound += 1;

    /*
      Options are only pulled apart when all four split the same way. A
      half-separated set would line up the English of one choice with the
      Hindi of another, which is worse than leaving them joined.
    */
    const halves = LETTERS.map((l) => splitBilingualOption(options[l] ?? ""));
    const bilingual = halves.every((h): h is [string, string] => h !== null);

    rows.push({
      question: english || hindi,
      questionhi: english ? hindi : "",
      option1: bilingual ? halves[0][0] : options.a,
      option2: bilingual ? halves[1][0] : options.b,
      option3: bilingual ? halves[2][0] : options.c,
      option4: bilingual ? halves[3][0] : options.d,
      option1hi: bilingual ? halves[0][1] : "",
      option2hi: bilingual ? halves[1][1] : "",
      option3hi: bilingual ? halves[2][1] : "",
      option4hi: bilingual ? halves[3][1] : "",
      correct,
      explanation: solution?.text ?? "",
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
        "options for any of them. Each option needs to start on its own line or " +
        'be marked clearly — "A. Delhi", "(a) Delhi" and "1. Delhi" all work. ' +
        "If the paper is laid out in columns or tables, use the CSV template instead.",
    };
  }

  return {
    rows,
    questionsFound: rows.length,
    answersFound,
    hindiLooksBroken: hindiLooksBroken(rows),
  };
}

/**
 * True when the Hindi in these rows is mis-encoded rather than merely odd.
 *
 * One stray matra is a typo in the paper; a tenth of them means the PDF's
 * font map is wrong and every Hindi word in the file is scrambled.
 */
function hindiLooksBroken(rows: Record<string, unknown>[]) {
  let total = 0;
  let stray = 0;

  for (const row of rows) {
    for (const value of Object.values(row)) {
      if (typeof value !== "string") continue;
      const counted = countStrayVowelSigns(value);
      total += counted.total;
      stray += counted.stray;
    }
  }

  return total >= 20 && stray / total > 0.1;
}

/** Everything from the first "answer key"-ish marker onwards, or nothing. */
function afterAnswerMarker(text: string) {
  const marker = /answer\s*key|answers?\s*[:\-]/i.exec(text);
  return marker ? text.slice(marker.index) : "";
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
