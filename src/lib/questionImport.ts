import Papa from "papaparse";
import ExcelJS from "exceljs";
import { parseQuestionsFromPdf } from "@/lib/pdfQuestions";

export type ParsedQuestion = {
  row: number;
  text: string;
  textHi: string;
  options: string[];
  optionsHi: string[];
  /** null when the source carried no answer key; an admin marks it later. */
  correctIndex: number | null;
  explanation: string;
  subject: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
};

export type RowError = { row: number; message: string };

export type ParseResult = {
  questions: ParsedQuestion[];
  errors: RowError[];
  totalRows: number;
  /** How many parsed questions still need an answer marked. */
  needsAnswer: number;
  /** Things worth telling the admin that do not make a row invalid. */
  warnings: string[];
  /** The source's Hindi is scrambled; the admin chooses what to do about it. */
  hindiLooksBroken: boolean;
};

export const TEMPLATE_HEADERS = [
  "question",
  "questionHi",
  "option1",
  "option2",
  "option3",
  "option4",
  "option1Hi",
  "option2Hi",
  "option3Hi",
  "option4Hi",
  "correct",
  "explanation",
  "subject",
  "difficulty",
] as const;

/*
  Valid subject ids are passed in rather than imported, because subjects now
  live in the database and an admin can add one at any time. An empty set
  means "do not check", so a caller without the list cannot reject every
  subject in the file.
*/
export type ImportOptions = {
  validSubjectIds?: Set<string>;
  allowMissingAnswer?: boolean;
};

/**
 * Removes Devanagari from a line of otherwise English text.
 *
 * Bilingual papers gloss their English inline — "1. Socialist (समाजवादी)" —
 * so dropping the Hindi column alone would leave the gloss behind in the
 * middle of the English question.
 */
function stripDevanagari(text: string) {
  return (
    text
      // A bracketed gloss with nothing but Hindi inside it.
      .replace(/[(（][^()（）]*[)）]/g, (m) =>
        /[\u0900-\u097F]/.test(m) && !/[A-Za-z]/.test(m) ? "" : m,
      )
      // The far half of "English / हिंदी".
      .replace(/\s*[/|]\s*[^A-Za-z]*[\u0900-\u097F][^A-Za-z]*$/, "")
      // Anything else still written in Devanagari.
      .replace(/[\u0900-\u097F]+/g, "")
      .replace(/\s{2,}/g, " ")
      .replace(/\s+([,.;:?!])/g, "$1")
      .trim()
  );
}

/** Strips the Hindi from every question, keeping the English intact. */
function withoutHindi(result: ParseResult): ParseResult {
  return {
    ...result,
    questions: result.questions.map((q) => ({
      ...q,
      text: stripDevanagari(q.text),
      textHi: "",
      options: q.options.map(stripDevanagari),
      optionsHi: [],
      explanation: stripDevanagari(q.explanation),
    })),
  };
}

/**
 * Header matching is deliberately loose. Real spreadsheets arrive with
 * "Question ", "QUESTION", "Option 1", "Ans" and so on — rejecting those would
 * make the importer useless in practice.
 */
function normaliseKey(key: string) {
  return key.toLowerCase().replace(/[\s_\-.]/g, "");
}

const HEADER_ALIASES: Record<string, string> = {
  question: "question",
  questions: "question",
  questiontext: "question",
  q: "question",
  questionhi: "textHi",
  questionhindi: "textHi",
  hindi: "textHi",
  option1hi: "option1Hi",
  option1hindi: "option1Hi",
  option2hi: "option2Hi",
  option2hindi: "option2Hi",
  option3hi: "option3Hi",
  option3hindi: "option3Hi",
  option4hi: "option4Hi",
  option4hindi: "option4Hi",
  option1: "option1",
  optiona: "option1",
  a: "option1",
  option2: "option2",
  optionb: "option2",
  b: "option2",
  option3: "option3",
  optionc: "option3",
  c: "option3",
  option4: "option4",
  optiond: "option4",
  d: "option4",
  correct: "correct",
  correctanswer: "correct",
  answer: "correct",
  ans: "correct",
  correctoption: "correct",
  explanation: "explanation",
  solution: "explanation",
  reason: "explanation",
  subject: "subject",
  topic: "subject",
  chapter: "subject",
  difficulty: "difficulty",
  level: "difficulty",
};

function mapRow(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const canonical = HEADER_ALIASES[normaliseKey(String(key))];
    if (!canonical) continue;
    out[canonical] = value === null || value === undefined ? "" : String(value).trim();
  }
  return out;
}

/**
 * Accepts "2", "B", "b", "option2", "Option B". Returns a 0-based index.
 * The template asks for 1-4 because that is what a non-programmer expects.
 */
function parseCorrect(value: string, optionCount: number): number | null {
  const v = value.trim().toLowerCase().replace(/^option\s*/, "");
  if (!v) return null;

  const asNumber = Number(v);
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= optionCount) {
    return asNumber - 1;
  }

  const letter = v.charCodeAt(0) - 97; // a = 0
  if (v.length === 1 && letter >= 0 && letter < optionCount) return letter;

  return null;
}

function parseDifficulty(value: string): "EASY" | "MEDIUM" | "HARD" {
  const v = value.trim().toUpperCase();
  if (v === "EASY" || v === "E") return "EASY";
  if (v === "HARD" || v === "H") return "HARD";
  return "MEDIUM";
}

function buildQuestion(
  mapped: Record<string, string>,
  rowNumber: number,
  allowMissingAnswer = false,
  validSubjectIds?: Set<string>,
) {
  const errors: string[] = [];

  const text = mapped.question ?? "";
  if (!text) errors.push("Question text is empty");

  const options = [mapped.option1, mapped.option2, mapped.option3, mapped.option4]
    .map((o) => (o ?? "").trim())
    .filter(Boolean);

  /*
    Hindi options line up with the English ones by position, so the array is
    sliced to the same length rather than filtered. Dropping a blank Hindi
    option would shift every one after it onto the wrong English choice —
    silently, and only visible to a student reading in Hindi.
  */
  const optionsHi = [
    mapped.option1Hi,
    mapped.option2Hi,
    mapped.option3Hi,
    mapped.option4Hi,
  ]
    .slice(0, options.length)
    .map((o) => (o ?? "").trim());

  // All blank means the file simply had no Hindi column.
  const hasHindiOptions = optionsHi.some(Boolean);

  if (options.length < 2) errors.push("Needs at least 2 options");

  const rawCorrect = (mapped.correct ?? "").trim();
  const correctIndex = parseCorrect(rawCorrect, options.length);

  /*
    A blank answer is tolerated only for sources that genuinely have none,
    such as a question paper whose key is published separately. A value that
    was supplied but matches no option is always an error: importing that as
    "unanswered" would bury a real mistake in the spreadsheet.
  */
  if (correctIndex === null && !(allowMissingAnswer && rawCorrect === "")) {
    errors.push(
      `Correct answer "${rawCorrect}" is not one of the ${options.length} options (use 1-4 or A-D)`,
    );
  }

  // Duplicate options usually mean a copy-paste slip in the spreadsheet.
  const unique = new Set(options.map((o) => o.toLowerCase()));
  if (unique.size !== options.length) errors.push("Two or more options are identical");

  const subject = (mapped.subject ?? "").trim();
  if (subject && validSubjectIds && validSubjectIds.size > 0 && !validSubjectIds.has(subject)) {
    errors.push(
      `Unknown subject "${subject}" — leave blank or use one of the ids from the template`,
    );
  }

  if (errors.length > 0) {
    return { question: null, errors: errors.map((message) => ({ row: rowNumber, message })) };
  }

  const question: ParsedQuestion = {
    row: rowNumber,
    text,
    textHi: mapped.textHi ?? "",
    options,
    optionsHi: hasHindiOptions ? optionsHi : [],
    correctIndex,
    explanation: mapped.explanation ?? "",
    subject,
    difficulty: parseDifficulty(mapped.difficulty ?? ""),
  };

  return { question, errors: [] as RowError[] };
}

function collect(
  rows: Record<string, unknown>[],
  allowMissingAnswer = false,
  validSubjectIds?: Set<string>,
): ParseResult {
  const questions: ParsedQuestion[] = [];
  const errors: RowError[] = [];

  rows.forEach((raw, i) => {
    // +2: one for the header row, one because humans count from 1.
    const rowNumber = i + 2;
    const mapped = mapRow(raw);

    // Skip rows that are entirely blank rather than reporting them as errors —
    // trailing empty rows are extremely common in exported spreadsheets.
    if (Object.values(mapped).every((v) => !v)) return;

    const { question, errors: rowErrors } = buildQuestion(
      mapped,
      rowNumber,
      allowMissingAnswer,
      validSubjectIds,
    );
    if (question) questions.push(question);
    errors.push(...rowErrors);
  });

  return {
    questions,
    errors,
    totalRows: questions.length + errors.length,
    needsAnswer: questions.filter((q) => q.correctIndex === null).length,
    warnings: [],
    hindiLooksBroken: false,
  };
}

export async function parseQuestionFile(
  file: File,
  validSubjectIds?: Set<string>,
  options: { dropHindi?: boolean } = {},
): Promise<ParseResult | { fatal: string }> {
  const name = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    if (name.endsWith(".csv") || name.endsWith(".txt")) {
      const parsed = Papa.parse<Record<string, unknown>>(buffer.toString("utf8"), {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (h) => h.trim(),
      });
      return collect(parsed.data, false, validSubjectIds);
    }

    if (name.endsWith(".xlsx") || name.endsWith(".xlsm")) {
      const workbook = new ExcelJS.Workbook();
      // exceljs ships its own Buffer typing, which no longer lines up with the
      // generic Buffer<ArrayBuffer> from current @types/node.
      await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
      const sheet = workbook.worksheets[0];
      if (!sheet) return { fatal: "That workbook has no sheets." };

      const headerRow = sheet.getRow(1);
      const headers: string[] = [];
      headerRow.eachCell((cell, col) => {
        headers[col] = String(cell.value ?? "").trim();
      });

      const rows: Record<string, unknown>[] = [];
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const record: Record<string, unknown> = {};
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          const key = headers[col];
          if (!key) return;
          // Cells can hold rich text or formula results, not just strings.
          const v = cell.value;
          if (v && typeof v === "object" && "richText" in v) {
            record[key] = (v.richText as { text: string }[])
              .map((t) => t.text)
              .join("");
          } else if (v && typeof v === "object" && "result" in v) {
            record[key] = (v as { result: unknown }).result;
          } else {
            record[key] = v;
          }
        });
        rows.push(record);
      });

      return collect(rows, false, validSubjectIds);
    }

    if (name.endsWith(".pdf")) {
      const extracted = await parseQuestionsFromPdf(buffer);
      if (extracted.fatal) return { fatal: extracted.fatal };

      /*
        A paper whose answers live in a separate key (or behind a QR code)
        still imports: the questions arrive as drafts and an admin marks the
        answers afterwards. The test stays unpublishable until they do.
      */
      const result = collect(extracted.rows, true, validSubjectIds);

      if (!extracted.hindiLooksBroken) return result;

      /*
        Scrambled Hindi is offered up rather than quietly stored. Keeping it
        puts nonsense in front of every Hindi-reading student; dropping it
        without saying so loses content the admin believes they imported.
      */
      return {
        ...(options.dropHindi ? withoutHindi(result) : result),
        hindiLooksBroken: true,
        warnings: [
          options.dropHindi
            ? "The Hindi in this PDF is scrambled, so it is being left out and " +
              "only the English will be imported."
            : "The Hindi in this PDF is scrambled and will be imported as it is.",
        ],
      };
    }

    return { fatal: "Upload a .csv, .xlsx or .pdf file." };
  } catch (error) {
    console.error("[questionImport] parse failed:", error);
    return { fatal: "Could not read that file. Check it is a valid CSV, Excel or PDF file." };
  }
}

/** The downloadable starter file, with two worked examples. */
export function buildTemplateCsv(subjectIds: string[] = []) {
  const rows = [
    TEMPLATE_HEADERS.join(","),
    [
      '"Which gate is known as the universal gate?"',
      '"कौन सा गेट यूनिवर्सल गेट कहलाता है?"',
      '"AND"',
      '"OR"',
      '"NAND"',
      '"XOR"',
      '"AND"',
      '"OR"',
      '"NAND"',
      '"XOR"',
      "3",
      '"NAND and NOR are universal gates: any other gate can be built from them alone."',
      "digital-electronics",
      "EASY",
    ].join(","),
    [
      '"Which page replacement algorithm suffers from Belady anomaly?"',
      '""',
      '"LRU"',
      '"FIFO"',
      '"Optimal"',
      '"LFU"',
      '""',
      '""',
      '""',
      '""',
      "B",
      '"FIFO can show more page faults when frames are increased. LRU and Optimal are stack algorithms and cannot."',
      "operating-system",
      "MEDIUM",
    ].join(","),
  ];

  const guide = [
    "",
    '"# HOW TO FILL THIS IN — delete these lines before uploading"',
    '"# correct: use 1 2 3 4 (or A B C D) to mark the right option"',
    '"# subject: optional, but it powers the weakness report. Valid ids below."',
    `"# ${subjectIds.length > 0 ? subjectIds.join(" | ") : "add subjects under Exams & syllabus first"}"`,
    '"# difficulty: EASY, MEDIUM or HARD. Defaults to MEDIUM if blank."',
    '"# the Hi columns are optional. Leave them all blank for English only."',
    '"# a Hindi option must stay in its own column, even if it is blank —"',
    '"# the positions are what pair it with the English option."',
  ];

  return [...rows, ...guide].join("\n");
}
