import { dbConnect } from "@/lib/mongodb";
import { Exam } from "@/models/Exam";
import { ExamPart } from "@/models/ExamPart";
import { ExamSubject } from "@/models/ExamSubject";

/**
 * Exam pattern and syllabus, read from the database.
 *
 * These pages used to be written for one exam in a content file, so adding a
 * second exam — or correcting a single question count — meant a code change and
 * a redeploy. Everything here is editable from the admin panel instead, and
 * every total is computed from the parts and subjects rather than stored
 * separately, so the figures on the page cannot drift from the data behind it.
 */

export type PaperCount = { label: string; questions: number | null };

export type LoadedExamPart = {
  id: string;
  slug: string;
  part: string;
  name: string;
  questions: number;
  marks: number;
  nature: string;
  scoring: boolean;
  isCore: boolean;
  blurb: string;
  topics: string[];
};

export type LoadedSubject = {
  id: string;
  slug: string;
  name: string;
  paperCounts: PaperCount[];
  /** Questions in the most recent paper; 0 when it did not appear. */
  questions: number;
  /** Share of the core part, as a percentage, to one decimal place. */
  weight: number;
  trend: "up" | "down" | "steady";
  blurb: string;
  topics: string[];
};

export type TrendInsight = {
  direction: "up" | "down" | "steady";
  title: string;
  detail: string;
};

export type LoadedSyllabus = {
  exam: {
    id: string;
    slug: string;
    name: string;
    shortName: string;
    authority: string;
    intro: string;
    caveat: string;
  };
  paperLabels: string[];
  parts: LoadedExamPart[];
  subjects: LoadedSubject[];
  /** Subjects in the latest paper, heaviest first. */
  scoredSubjects: LoadedSubject[];
  /** In the syllabus but absent from the latest breakdown. */
  supportingSubjects: LoadedSubject[];
  meta: {
    totalQuestions: number;
    totalMarks: number;
    meritMarks: number;
    coreQuestions: number;
    totalSubjects: number;
    scoredSubjects: number;
    totalTopics: number;
    paperCount: number;
  };
  trendInsights: TrendInsight[];
};

/** How many insight cards the exam-pattern page shows. */
const MAX_INSIGHTS = 5;

/** First and last paper in which the subject actually appeared. */
function firstAndLast(counts: PaperCount[]) {
  const present = counts.filter((c) => c.questions !== null && c.questions !== undefined);
  if (present.length === 0) return null;
  return { first: present[0], last: present[present.length - 1] };
}

function buildInsights(subjects: LoadedSubject[], paperLabels: string[]): TrendInsight[] {
  if (paperLabels.length < 2) return [];

  const scored = subjects
    .map((subject) => {
      const edge = firstAndLast(subject.paperCounts);
      if (!edge) return null;
      const from = edge.first.questions ?? 0;
      const to = edge.last.questions ?? 0;
      return { subject, from, to, edge, delta: Math.abs(to - from) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  /*
    Ranked by how much the subject actually moved, so the cards say something
    rather than restating the first five rows of the table. A subject that
    vanished from the latest paper is the biggest news of all, so it sorts
    with a deliberate boost.
  */
  const missingFromLatest = (s: LoadedSubject) => {
    const last = s.paperCounts[s.paperCounts.length - 1];
    return !last || last.questions === null || last.questions === undefined;
  };

  return scored
    .sort((a, b) => {
      const aGone = missingFromLatest(a.subject) ? 1 : 0;
      const bGone = missingFromLatest(b.subject) ? 1 : 0;
      if (aGone !== bGone) return bGone - aGone;
      return b.delta - a.delta;
    })
    .slice(0, MAX_INSIGHTS)
    .map(({ subject, from, to, edge }) => {
      const gone = missingFromLatest(subject);
      const latestLabel = paperLabels[paperLabels.length - 1];

      if (gone) {
        return {
          direction: "down" as const,
          title: `${subject.name} has dropped out`,
          detail: `${from} question${from === 1 ? "" : "s"} in ${edge.first.label}, ${to} in ${edge.last.label}, and absent from the ${latestLabel} breakdown.`,
        };
      }

      const direction = subject.trend;
      const movement =
        to > from ? "is growing" : to < from ? "is shrinking" : "stays steady";

      return {
        direction,
        title: `${subject.name} ${movement}`,
        detail:
          to === from
            ? `${to} question${to === 1 ? "" : "s"} in both ${edge.first.label} and ${edge.last.label} — the most predictable kind of section.`
            : `${from} question${from === 1 ? "" : "s"} in ${edge.first.label} → ${to} in ${edge.last.label}, now ${subject.weight}% of the core paper.`,
      };
    });
}

/**
 * The exam shown on the public syllabus and exam-pattern pages.
 * `slug` picks a specific one; without it, the first published exam is used.
 */
export async function getSyllabus(slug?: string): Promise<LoadedSyllabus | null> {
  await dbConnect();

  const exam = await Exam.findOne(
    slug ? { slug: slug.toLowerCase(), isPublished: true } : { isPublished: true },
  )
    .sort({ order: 1, createdAt: 1 })
    .lean();

  if (!exam) return null;

  const [partDocs, subjectDocs] = await Promise.all([
    ExamPart.find({ examId: exam._id }).sort({ order: 1, createdAt: 1 }).lean(),
    ExamSubject.find({ examId: exam._id }).sort({ order: 1, createdAt: 1 }).lean(),
  ]);

  const parts: LoadedExamPart[] = partDocs.map((p) => ({
    id: String(p._id),
    slug: p.slug,
    part: p.part ?? "",
    name: p.name,
    questions: p.questions ?? 0,
    marks: p.marks ?? 0,
    nature: p.nature ?? "",
    scoring: Boolean(p.scoring),
    isCore: Boolean(p.isCore),
    blurb: p.blurb ?? "",
    topics: p.topics ?? [],
  }));

  // Weightage is a share of the analysed part, not of the whole paper.
  const corePart = parts.find((p) => p.isCore);
  const coreQuestions = corePart?.questions ?? 0;

  const paperLabels =
    exam.paperLabels?.length > 0
      ? exam.paperLabels
      : // Fall back to whatever labels the subjects themselves carry.
        [
          ...new Set(
            subjectDocs.flatMap((s) => (s.paperCounts ?? []).map((c) => c.label)),
          ),
        ];

  const subjects: LoadedSubject[] = subjectDocs.map((s) => {
    /*
      Normalised against the exam's own paper list so that a subject added
      before a new paper existed still lines up with the table columns.
    */
    const byLabel = new Map(
      (s.paperCounts ?? []).map((c) => [c.label, c.questions ?? null]),
    );
    const paperCounts: PaperCount[] = paperLabels.map((label) => ({
      label,
      questions: byLabel.has(label) ? (byLabel.get(label) ?? null) : null,
    }));

    const latest = paperCounts[paperCounts.length - 1];
    const questions = latest?.questions ?? 0;

    return {
      id: String(s._id),
      slug: s.slug,
      name: s.name,
      paperCounts,
      questions,
      weight:
        coreQuestions > 0 ? Math.round((questions / coreQuestions) * 1000) / 10 : 0,
      trend: (s.trend ?? "steady") as "up" | "down" | "steady",
      blurb: s.blurb ?? "",
      topics: s.topics ?? [],
    };
  });

  const scoredSubjects = subjects
    .filter((s) => s.questions > 0)
    .sort((a, b) => b.questions - a.questions);
  const supportingSubjects = subjects.filter((s) => s.questions === 0);

  return {
    exam: {
      id: String(exam._id),
      slug: exam.slug,
      name: exam.name,
      shortName: exam.shortName || exam.name,
      authority: exam.authority ?? "",
      intro: exam.intro ?? "",
      caveat: exam.caveat ?? "",
    },
    paperLabels,
    parts,
    subjects,
    scoredSubjects,
    supportingSubjects,
    meta: {
      totalQuestions: parts.reduce((n, p) => n + p.questions, 0),
      totalMarks: parts.reduce((n, p) => n + p.marks, 0),
      meritMarks: parts.filter((p) => p.scoring).reduce((n, p) => n + p.marks, 0),
      coreQuestions,
      totalSubjects: subjects.length,
      scoredSubjects: scoredSubjects.length,
      totalTopics: subjects.reduce((n, s) => n + s.topics.length, 0),
      paperCount: paperLabels.length,
    },
    trendInsights: buildInsights(subjects, paperLabels),
  };
}

/** Subject options for the admin question editor and the bulk importer. */
export async function getSubjectOptions(): Promise<{ id: string; name: string }[]> {
  await dbConnect();
  const docs = await ExamSubject.find({})
    .select("slug name order")
    .sort({ order: 1, name: 1 })
    .lean();
  return docs.map((s) => ({ id: s.slug, name: s.name }));
}
