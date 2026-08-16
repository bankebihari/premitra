import {
  examParts,
  scoredSubjects,
  supportingSubjects,
  syllabusMeta,
} from "./syllabus";

export type SeriesTest = {
  title: string;
  questions: number;
  minutes: number;
  free?: boolean;
  subjectId?: string;
};

export type SeriesSection = {
  name: string;
  intro: string;
  tests: SeriesTest[];
};

export type Series = {
  slug: string;
  title: string;
  shortTitle: string;
  exam: string;
  summary: string;
  description: string[];
  status: "live" | "coming-soon";
  language: string;
  totalTests: number;
  totalQuestions: number;
  highlights: string[];
  sections: SeriesSection[];
};

// One test per scoring subject, heaviest first, sized to its real weightage.
const subjectTests: SeriesTest[] = scoredSubjects.map((subject, i) => ({
  title: subject.name,
  subjectId: subject.id,
  questions: Math.max(25, subject.questions * 3),
  minutes: Math.max(25, subject.questions * 3),
  // The two heaviest subjects are free — 40% of the CS paper, so a student can
  // judge the series on the material that actually decides their rank.
  free: i < 2,
}));

const supportingTests: SeriesTest[] = supportingSubjects.map((subject) => ({
  title: subject.name,
  subjectId: subject.id,
  questions: 25,
  minutes: 25,
}));

const generalStudiesTests: SeriesTest[] = [
  { title: "Reasoning & Mental Ability", questions: 40, minutes: 35 },
  { title: "Mathematics", questions: 40, minutes: 40 },
  { title: "Bihar General Knowledge", questions: 40, minutes: 30, free: true },
  { title: "Indian Polity & History", questions: 40, minutes: 35 },
  { title: "Geography & General Science", questions: 40, minutes: 35 },
  { title: "Current Affairs", questions: 40, minutes: 30 },
];

const languageTests: SeriesTest[] = [
  { title: "Hindi — Grammar & Comprehension", questions: 30, minutes: 25 },
  { title: "English — Grammar & Comprehension", questions: 30, minutes: 25 },
];

const unitTests: SeriesTest[] = [
  { title: "CS Unit Test 1 — Digital Electronics + COA", questions: 50, minutes: 45 },
  { title: "CS Unit Test 2 — Operating System + Fundamentals", questions: 50, minutes: 45 },
  { title: "CS Unit Test 3 — DSA + DBMS", questions: 50, minutes: 45 },
  { title: "CS Unit Test 4 — Networks + Software Engineering", questions: 50, minutes: 45 },
  { title: "CS Unit Test 5 — IoT & AI + Web + E-Commerce", questions: 50, minutes: 45 },
];

// Full papers in the exact 150-question, three-part TRE pattern.
const mockTests: SeriesTest[] = Array.from({ length: 10 }, (_, i) => ({
  title: `Full Mock Test ${i + 1} — Complete TRE Pattern`,
  questions: syllabusMeta.totalQuestions,
  minutes: 150,
  free: i === 0,
}));

const allTests = [
  ...subjectTests,
  ...supportingTests,
  ...generalStudiesTests,
  ...languageTests,
  ...unitTests,
  ...mockTests,
];

export const seriesList: Series[] = [
  {
    slug: "bpsc-tre-computer-science",
    title: "BPSC TRE 4.0 — Computer Science Teacher Test Series",
    shortTitle: "BPSC TRE 4.0 CS Teacher",
    exam: "BPSC TRE 4.0 · Computer Science Teacher (Classes 11–12)",
    summary:
      "Complete test series for all three parts of the TRE paper — Computer Science, General Studies and Language — built on the question distribution of TRE 1.0, 2.0 and 3.0.",
    description: [
      "The TRE paper is 150 questions in three parts, and only 120 of those marks count towards merit. Part 1 Language is qualifying only. Part 2 General Studies is 40 marks that most Computer Science candidates badly under-prepare. Part 3 is the 80-mark core.",
      "Within Computer Science the weightage is nowhere near even. Digital Electronics and Operating System were 32 of 80 questions in TRE 3.0 — 40% of the core paper between them, while E-Commerce was 3. This series is ordered by that real weightage, so your first hours go where your marks are.",
      "And because there is no negative marking, the tests are scored the same way: a wrong answer costs you nothing, so the habit this series builds is to attempt everything.",
    ],
    status: "live",
    language: "English + Hindi",
    totalTests: allTests.length,
    totalQuestions: allTests.reduce((n, t) => n + t.questions, 0),
    highlights: [
      "Covers all three parts — CS, General Studies and Language",
      "Ordered by real TRE weightage, heaviest subject first",
      "10 full mocks in the exact 150-question TRE pattern",
      "No negative marking, exactly like the real paper",
      "Every question tagged to its subject for an accurate weakness report",
      "Previous-year trend built into the question mix",
    ],
    sections: [
      {
        name: `Stage 1 — Computer Science by subject (Part 3, ${syllabusMeta.csQuestions} marks)`,
        intro:
          "One test per subject, ordered by how many questions it actually carries. Start at the top and work down.",
        tests: subjectTests,
      },
      {
        name: "Stage 2 — Supporting CS topics",
        intro:
          "In the TRE 4.0 syllabus but absent from the latest question breakdown. Cover them so nothing surprises you.",
        tests: supportingTests,
      },
      {
        name: `Stage 3 — General Studies (Part 2, ${examParts[1].marks} marks)`,
        intro:
          "A third of your merit total, and where Computer Science candidates most often lose selection.",
        tests: generalStudiesTests,
      },
      {
        name: `Stage 4 — Language (Part 1, qualifying)`,
        intro:
          "Enough practice to clear the bar comfortably. Do not over-invest here — these marks do not count.",
        tests: languageTests,
      },
      {
        name: "Stage 5 — Unit tests",
        intro: "Related subjects combined, so you learn to switch topics without losing time.",
        tests: unitTests,
      },
      {
        name: "Stage 6 — Full-length mocks",
        intro:
          "Complete 150-question papers across all three parts, under real exam timing.",
        tests: mockTests,
      },
    ],
  },
];

export const upcomingSeries = [
  { title: "BPSC TRE — Other Subjects", note: "Maths, Science, Commerce" },
  { title: "Bihar STET — Computer Science", note: "Paper 1 & 2" },
  { title: "KVS / NVS Computer Instructor", note: "Pattern-matched mocks" },
  { title: "BSSC / BPSC IT Posts", note: "Bihar-specific pattern" },
] as const;

export function getSeries(slug: string) {
  return seriesList.find((s) => s.slug === slug);
}
