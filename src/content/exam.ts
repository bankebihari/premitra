import { dataCaveat, examParts, scoredSubjects, syllabusMeta } from "./syllabus";

export const examInfo = {
  name: "BPSC TRE 4.0 — Computer Science Teacher",
  authority: "Bihar Public Service Commission",
  level: "Classes 11–12 (Senior Secondary)",
  caveat: dataCaveat,
};

export const examPattern = {
  note: "Three parts, 150 questions, 150 marks. Part 1 is qualifying only — the 120 marks from Parts 2 and 3 decide your merit.",
  meta: [
    { label: "Total questions", value: String(syllabusMeta.totalQuestions) },
    { label: "Total marks", value: String(syllabusMeta.totalMarks) },
    { label: "Marks that count", value: `${syllabusMeta.meritMarks} (Parts 2 + 3)` },
    { label: "Negative marking", value: "None" },
    { label: "Duration", value: "2.5 – 3 hours" },
    { label: "Question type", value: "Objective, 4 options" },
    { label: "Medium", value: "Hindi & English" },
  ],
  parts: examParts,
  sections: scoredSubjects.map((s) => ({
    name: s.name,
    questions: s.questions,
    share: s.weight,
    note: s.blurb,
  })),
};

/**
 * No negative marking is the single most important fact about this paper, and
 * it reverses the usual advice about guessing.
 */
export const noNegativeMarking = {
  headline: "There is no negative marking. Leave nothing blank.",
  points: [
    "A blank answer scores exactly zero. A guess scores zero or one. Guessing is never worse.",
    "With four options, a pure random guess is worth 0.25 marks on average. Across 20 unknown questions that is about 5 free marks.",
    "Eliminate one option and a guess is worth 0.33. Eliminate two and it is worth 0.5.",
    "Budget time to reach the last question. Running out of time costs you more here than a wrong answer ever can.",
    "In the final five minutes, fill in every remaining bubble even if you have not read the question.",
  ],
};

export const preparationStrategy = [
  {
    phase: "Weeks 1–4",
    title: "Digital Electronics and Operating System",
    detail:
      "These two are 32 of the 80 CS questions — 40% of the core paper on their own. Number systems, K-maps, flip-flops, counters, then CPU scheduling, deadlock, paging and page replacement. Nothing else matters until these are solid.",
  },
  {
    phase: "Weeks 5–7",
    title: "Computer Organization, Data Structures, IoT & AI",
    detail:
      "24 more questions, and all three are trending upward. COA went from 2 questions to 10 in one cycle — treat it as a major subject now, not a minor one.",
  },
  {
    phase: "Weeks 8–10",
    title: "Networks, Software Engineering, DBMS",
    detail:
      "17 questions, and the most predictable ones in the paper. Networks has been exactly 6 questions in all three papers. Definition-heavy, so daily revision beats deep problem-solving.",
  },
  {
    phase: "Weeks 11–12",
    title: "Web Technology, E-Commerce, and the leftovers",
    detail:
      "The last 7 CS questions, plus Computer Fundamentals, Programming and Mathematical Foundations — in the TRE 4.0 syllabus but not in the recent breakdown. Cover them, do not camp on them.",
  },
  {
    phase: "Weeks 13–15",
    title: "General Studies — 40 marks you cannot ignore",
    detail:
      "A third of your merit total. Reasoning, mathematics, Bihar GK and current affairs. Candidates lose selection here far more often than they lose it in Computer Science.",
  },
  {
    phase: "Weeks 16–18",
    title: "Full mocks and the language paper",
    detail:
      "One full 150-question mock every alternate day, in your exam slot. Keep Language ticking over just enough to clear the qualifying bar — no more than that.",
  },
];

export const markingScheme = [
  { label: "Correct answer", value: "+1 mark", tone: "positive" as const },
  { label: "Wrong answer", value: "0 — no penalty", tone: "neutral" as const },
  { label: "Not attempted", value: "0 marks", tone: "neutral" as const },
  { label: "Best strategy", value: "Attempt all 150", tone: "positive" as const },
];
