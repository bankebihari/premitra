export type Feature = {
  icon: string; // lucide icon name, resolved in the UI
  title: string;
  detail: string;
};

/** Short list — used on the landing page. */
export const coreFeatures: Feature[] = [
  {
    icon: "Timer",
    title: "Real exam timing",
    detail:
      "Every test runs on a live countdown with auto-submit, so you learn to finish inside the clock instead of hoping you will on the day.",
  },
  {
    icon: "BookOpenCheck",
    title: "A solution for every question",
    detail:
      "Not just the correct option — a written explanation of why it is correct and why the others are not.",
  },
  {
    icon: "LayoutGrid",
    title: "Exam-style question palette",
    detail:
      "Save & Next, Mark for Review, Clear Response, and a colour-coded palette identical to the real CBT screen.",
  },
  {
    icon: "TrendingUp",
    title: "Progress you can actually read",
    detail:
      "Accuracy, speed and subject-wise strength tracked across attempts, so you know what to revise tonight.",
  },
  {
    icon: "Target",
    title: "Weakness detection",
    detail:
      "The dashboard surfaces the units where you keep losing marks and points you back at the right practice test.",
  },
  {
    icon: "Smartphone",
    title: "Works on your phone",
    detail:
      "Full test-taking experience on mobile. Practise in the gaps in your day, not only at a desk.",
  },
];

/** Long list — used on /what-you-get. */
export const detailedFeatures: {
  group: string;
  intro: string;
  items: Feature[];
}[] = [
  {
    group: "The question bank",
    intro: "The content itself — what you are actually paying for.",
    items: [
      {
        icon: "Library",
        title: "2,400+ curated questions",
        detail:
          "Written against the official syllabus, not scraped. Each one is tagged to a unit so your reports mean something.",
      },
      {
        icon: "Layers",
        title: "Three levels of practice",
        detail:
          "Subject tests to fix basics, unit tests to combine topics, and full-length mocks to simulate the paper.",
      },
      {
        icon: "FileText",
        title: "Previous-year pattern questions",
        detail:
          "Questions modelled on the style and difficulty that has actually appeared in recruitment papers.",
      },
      {
        icon: "Languages",
        title: "English and Hindi",
        detail:
          "Attempt in the medium you are comfortable with. Switch at any time inside the test.",
      },
    ],
  },
  {
    group: "The test experience",
    intro: "Built to feel like the exam hall, not like a quiz app.",
    items: [
      {
        icon: "Timer",
        title: "Live countdown with auto-submit",
        detail:
          "The paper submits itself when time ends, exactly like the real CBT. No extra seconds.",
      },
      {
        icon: "LayoutGrid",
        title: "Colour-coded question palette",
        detail:
          "Answered, not answered, marked for review, and answered-and-marked — the same four states you will see on exam day.",
      },
      {
        icon: "Calculator",
        title: "Negative marking applied",
        detail:
          "Scores are calculated with the real penalty, so your practice score is an honest prediction.",
      },
      {
        icon: "RotateCcw",
        title: "Re-attempt and compare",
        detail:
          "Take a test again after revision and see the two attempts side by side.",
      },
    ],
  },
  {
    group: "After the test",
    intro: "The part most students skip — and the part that actually raises scores.",
    items: [
      {
        icon: "BookOpenCheck",
        title: "Full solution review",
        detail:
          "Walk through every question with your answer, the correct answer and the explanation together on one screen.",
      },
      {
        icon: "PieChart",
        title: "Accuracy and attempt analysis",
        detail:
          "Correct, wrong, skipped, accuracy percentage and time spent — per test and across your whole history.",
      },
      {
        icon: "TrendingUp",
        title: "Subject-wise strength report",
        detail:
          "See which of the twelve units are carrying you and which are quietly costing you marks.",
      },
      {
        icon: "History",
        title: "Complete attempt history",
        detail:
          "Every test you have taken, scored and dated, so improvement is visible instead of imagined.",
      },
    ],
  },
  {
    group: "Access and support",
    intro: "How the subscription works day to day.",
    items: [
      {
        icon: "ShieldCheck",
        title: "One account, any device",
        detail:
          "Log in with email and password or with Google. Your progress follows you between phone and laptop.",
      },
      {
        icon: "MessageCircle",
        title: "WhatsApp support",
        detail:
          "Payment questions, access problems or a doubt in a solution — message us and get a real reply.",
      },
      {
        icon: "PlusCircle",
        title: "New tests during your plan",
        detail:
          "Tests added while your subscription is active are included at no extra cost.",
      },
      {
        icon: "CalendarClock",
        title: "Clear expiry, no auto-charge",
        detail:
          "You always see the exact date your access ends. Nothing renews automatically and no card is stored.",
      },
    ],
  },
];
