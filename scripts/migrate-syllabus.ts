/**
 * Moves the BPSC TRE 4.0 syllabus out of the old content file and into the
 * database, so it can be edited from the admin panel.
 *
 *   npx tsx --env-file=.env.local scripts/migrate-syllabus.ts
 *
 * Safe to run repeatedly: rows are matched on slug and updated in place, so a
 * second run will not duplicate anything. Topics and counts are overwritten
 * from the file, so do not re-run it after editing the syllabus in the admin
 * panel — that would put the old figures back.
 */
import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Exam } from "@/models/Exam";
import { ExamPart } from "@/models/ExamPart";
import { ExamSubject } from "@/models/ExamSubject";
import { dataCaveat, examParts, subjects } from "./legacy-syllabus";

const EXAM = {
  slug: "bpsc-tre-4-computer-science",
  name: "BPSC TRE 4.0 — Computer Science Teacher",
  shortName: "BPSC TRE 4.0",
  authority: "Bihar Public Service Commission",
  intro:
    "BPSC TRE 4.0 — Computer Science Teacher, Classes 11–12 (Senior Secondary). " +
    "150 questions, 150 marks, three parts — and no negative marking, which " +
    "should change how you attempt the paper.",
  caveat: dataCaveat,
  paperLabels: ["TRE 1.0", "TRE 2.0", "TRE 3.0"],
  isPublished: true,
  order: 0,
};

async function main() {
  await dbConnect();
  console.log(`Connected to ${mongoose.connection.name}\n`);

  const exam = await Exam.findOneAndUpdate(
    { slug: EXAM.slug },
    { $set: EXAM },
    { upsert: true, new: true },
  );
  console.log(`Exam: ${exam.name}`);

  console.log("\nParts:");
  for (const [index, part] of examParts.entries()) {
    await ExamPart.findOneAndUpdate(
      { examId: exam._id, slug: part.id },
      {
        $set: {
          examId: exam._id,
          slug: part.id,
          part: part.part,
          name: part.name,
          questions: part.questions,
          marks: part.marks,
          nature: part.nature,
          scoring: part.scoring,
          // The CS part is the one whose subject weightage is analysed.
          isCore: part.id === "computer-science",
          blurb: part.blurb,
          topics: [...part.topics],
          order: index,
        },
      },
      { upsert: true },
    );
    console.log(`  ${part.part.padEnd(7)} ${part.name}`);
  }

  console.log("\nSubjects:");
  for (const [index, subject] of subjects.entries()) {
    await ExamSubject.findOneAndUpdate(
      { examId: exam._id, slug: subject.id },
      {
        $set: {
          examId: exam._id,
          slug: subject.id,
          name: subject.name,
          // null is preserved: absent from a paper is not zero questions.
          paperCounts: [
            { label: "TRE 1.0", questions: subject.tre1 },
            { label: "TRE 2.0", questions: subject.tre2 },
            { label: "TRE 3.0", questions: subject.tre3 },
          ],
          trend: subject.trend,
          blurb: subject.blurb,
          topics: [...subject.topics],
          order: index,
        },
      },
      { upsert: true },
    );
    console.log(
      `  ${subject.name.padEnd(38)} ${subject.topics.length} topics`,
    );
  }

  console.log(
    `\nDone. ${examParts.length} parts and ${subjects.length} subjects are now editable at /admin/syllabus.\n`,
  );
}

main()
  .catch((error) => {
    console.error("\nMigration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
