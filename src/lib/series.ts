import mongoose from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { Series } from "@/models/Series";
import { Test } from "@/models/Test";

/**
 * Series data for the public site, read from the database.
 *
 * This deliberately has no fallback to bundled content. An earlier version of
 * the site rendered every public page from a hardcoded file, so a series
 * created and published in the admin panel was stored correctly and then never
 * shown to anyone — including to students who had paid for it. A quiet
 * fallback would hide exactly that class of bug again, so when there is
 * nothing published the pages show an empty state and say so.
 */

export type SeriesTest = {
  id: string;
  title: string;
  questions: number;
  minutes: number;
  free: boolean;
  subjectId?: string;
};

export type SeriesSection = {
  name: string;
  intro: string;
  tests: SeriesTest[];
};

export type LoadedSeries = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  exam: string;
  summary: string;
  description: string[];
  language: string;
  status: "live" | "coming-soon";
  totalTests: number;
  totalQuestions: number;
  freeTests: number;
  highlights: string[];
  sections: SeriesSection[];
};

/** Tests with no stage still need a home, rather than vanishing from the page. */
const UNGROUPED = "Tests";

type SeriesLean = {
  _id: mongoose.Types.ObjectId;
  slug: string;
  title: string;
  exam: string;
  summary: string;
  description: string;
  language: string;
  isPublished: boolean;
};

type TestLean = {
  _id: mongoose.Types.ObjectId;
  seriesId: mongoose.Types.ObjectId;
  title: string;
  stage: string;
  description: string;
  durationMinutes: number;
  isFree: boolean;
  questionCount: number;
};

/**
 * Builds the view model for one series from its own row and its tests.
 * Figures are derived from the tests themselves, never stored separately,
 * so the page cannot drift from what is actually in the database.
 */
function assemble(doc: SeriesLean, tests: TestLean[]): LoadedSeries {
  const sections: SeriesSection[] = [];
  const byName = new Map<string, SeriesSection>();

  // Tests arrive already sorted, so first appearance fixes the stage order.
  for (const test of tests) {
    const name = test.stage?.trim() || UNGROUPED;
    let section = byName.get(name);
    if (!section) {
      section = { name, intro: "", tests: [] };
      byName.set(name, section);
      sections.push(section);
    }
    section.tests.push({
      id: String(test._id),
      title: test.title,
      questions: test.questionCount,
      minutes: test.durationMinutes,
      free: Boolean(test.isFree),
    });
  }

  const totalQuestions = tests.reduce((n, t) => n + (t.questionCount ?? 0), 0);
  const freeTests = tests.filter((t) => t.isFree).length;

  /*
    Highlights are generated from real counts rather than stored marketing
    copy, so they cannot claim something the series does not contain.
  */
  const highlights: string[] = [];
  if (freeTests > 0) highlights.push(`${freeTests} free test${freeTests === 1 ? "" : "s"}`);
  if (totalQuestions > 0) highlights.push(`${totalQuestions} questions`);
  if (sections.length > 0) {
    highlights.push(`${sections.length} stage${sections.length === 1 ? "" : "s"}`);
  }
  if (doc.language) highlights.push(doc.language);

  return {
    id: String(doc._id),
    slug: doc.slug,
    title: doc.title,
    shortTitle: doc.title,
    exam: doc.exam ?? "",
    summary: doc.summary ?? "",
    description: (doc.description ?? "")
      .split("\n\n")
      .map((p) => p.trim())
      .filter(Boolean),
    language: doc.language || "English",
    status: doc.isPublished ? "live" : "coming-soon",
    totalTests: tests.length,
    totalQuestions,
    freeTests,
    highlights,
    sections,
  };
}

/** Every published series, each with its published tests grouped by stage. */
export async function getPublishedSeries(): Promise<LoadedSeries[]> {
  try {
    await dbConnect();

    const docs = (await Series.find({ isPublished: true })
      .sort({ order: 1, createdAt: 1 })
      .lean()) as unknown as SeriesLean[];

    if (docs.length === 0) return [];

    // One query for every series' tests, rather than one per series.
    const tests = (await Test.find({
      seriesId: { $in: docs.map((d) => d._id) },
      isPublished: true,
    })
      .sort({ order: 1, createdAt: 1 })
      .lean()) as unknown as TestLean[];

    const grouped = new Map<string, TestLean[]>();
    for (const test of tests) {
      const key = String(test.seriesId);
      const list = grouped.get(key);
      if (list) list.push(test);
      else grouped.set(key, [test]);
    }

    return docs.map((doc) => assemble(doc, grouped.get(String(doc._id)) ?? []));
  } catch (error) {
    // A failure here must not be mistaken for "nothing published".
    console.error("[series] could not load published series:", error);
    throw error;
  }
}

/** One published series by its slug, or null when there is no such series. */
export async function getSeriesBySlug(slug: string): Promise<LoadedSeries | null> {
  await dbConnect();

  const doc = (await Series.findOne({
    slug: slug.toLowerCase(),
    isPublished: true,
  }).lean()) as unknown as SeriesLean | null;

  if (!doc) return null;

  const tests = (await Test.find({ seriesId: doc._id, isPublished: true })
    .sort({ order: 1, createdAt: 1 })
    .lean()) as unknown as TestLean[];

  return assemble(doc, tests);
}
