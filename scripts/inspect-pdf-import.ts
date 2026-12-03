/**
 * Shows what the bulk importer will make of a question PDF, without uploading
 * it. Run it before an import to see the questions, options, answers and
 * explanations as they will be stored:
 *
 *   npx tsx scripts/inspect-pdf-import.ts path/to/paper.pdf
 *
 * Use --text to dump the PDF's raw text layer instead, which is the thing to
 * look at when a paper will not parse.
 */
import { readFileSync } from "node:fs";
import { parseQuestionsFromPdf } from "../src/lib/pdfQuestions";

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: npx tsx scripts/inspect-pdf-import.ts <file.pdf> [--text]");
    process.exit(1);
  }

  const buffer = readFileSync(file);

  if (process.argv.includes("--text")) {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const doc = await getDocumentProxy(new Uint8Array(buffer));
    const result = await extractText(doc, { mergePages: true });
    console.log(Array.isArray(result.text) ? result.text.join("\n") : result.text);
    return;
  }

  const extraction = await parseQuestionsFromPdf(buffer);

  if (extraction.fatal) {
    console.error(`\n${extraction.fatal}\n`);
    console.error("Run again with --text to see what the PDF actually contains.");
    process.exit(1);
  }

  console.log(
    `\n${extraction.questionsFound} question(s), ${extraction.answersFound} with an answer\n`,
  );

  if (extraction.hindiLooksBroken) {
    console.log(
      "! The Hindi in this PDF is mis-encoded: its font map is wrong, so the\n" +
        "  text layer holds scrambled letters. It cannot be repaired here — the\n" +
        "  paper needs re-exporting with a Unicode font, or OCR.\n",
    );
  }

  extraction.rows.forEach((row, i) => {
    const correct = Number(row.correct);
    console.log(`${i + 1}. ${row.question}`);
    if (row.questionhi) console.log(`   ${row.questionhi}`);
    [row.option1, row.option2, row.option3, row.option4].forEach((option, n) => {
      const hi = row[`option${n + 1}hi`];
      console.log(`   ${n + 1 === correct ? "✓" : " "} ${String.fromCharCode(97 + n)}) ${option}`);
      if (hi) console.log(`        ${hi}`);
    });
    if (!correct) console.log("     (no answer found — an admin must mark this one)");
    if (row.explanation) console.log(`   ↳ ${row.explanation}`);
    console.log();
  });
}

main();
