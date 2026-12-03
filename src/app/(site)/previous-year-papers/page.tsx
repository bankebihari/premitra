import Link from "next/link";
import { ArrowRight, FileClock, Lock } from "lucide-react";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/mongodb";
import { Test } from "@/models/Test";
import { Series } from "@/models/Series";
import { getAccessState } from "@/lib/access";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/site/PageHero";

export const metadata = {
  title: "Previous year papers",
  description:
    "Every past BPSC TRE paper on PrepMitra, grouped by year, with the full solution after you submit.",
};
export const dynamic = "force-dynamic";

export default async function PreviousYearPapersPage() {
  await dbConnect();

  const session = await auth();
  const viewer = session?.user ?? null;
  const access = viewer
    ? await getAccessState(viewer.id)
    : { hasAccess: false, subscription: null };
  const unlockedAll = viewer?.role === "ADMIN" || access.hasAccess;

  /*
    Only published tests from published series. A past paper sitting in a draft
    series is not ready to be sat, and listing it here would be a dead link
    with a lock on it for no reason.
  */
  const publishedSeries = await Series.find({ isPublished: true })
    .select("_id title slug")
    .lean();
  const seriesById = new Map(publishedSeries.map((s) => [String(s._id), s]));

  const papers = await Test.find({
    isPreviousYear: true,
    isPublished: true,
    seriesId: { $in: publishedSeries.map((s) => s._id) },
  })
    .sort({ year: -1, order: 1 })
    .lean();

  // Newest year first; papers with no year set fall into their own group last.
  const byYear = new Map<number, typeof papers>();
  for (const paper of papers) {
    const key = paper.year || 0;
    byYear.set(key, [...(byYear.get(key) ?? []), paper]);
  }
  const years = [...byYear.keys()].sort((a, b) => {
    if (a === 0) return 1;
    if (b === 0) return -1;
    return b - a;
  });

  return (
    <>
      <PageHero
        eyebrow="Past papers"
        title="Every previous year paper, in one place"
        description="Sit a real paper under real timing. The full solution, your rank and your subject breakdown come the moment you submit."
      />

      <Container className="py-12 sm:py-16">
        {papers.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-ink-300 bg-white p-10 text-center">
            <FileClock className="mx-auto size-8 text-ink-300" />
            <p className="mt-4 font-display text-lg font-bold text-ink-900">
              No past papers yet
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
              They appear here as soon as they are published. In the meantime,
              the mock tests cover the same syllabus.
            </p>
            <ButtonLink href="/series" size="lg" className="mt-7">
              Browse the test series
            </ButtonLink>
          </div>
        ) : (
          <div className="space-y-12">
            {years.map((year) => (
              <section key={year}>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-900">
                  {year === 0 ? "Year not recorded" : year}
                </h2>

                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                  {(byYear.get(year) ?? []).map((paper) => {
                    const series = seriesById.get(String(paper.seriesId));
                    const open =
                      unlockedAll || (paper.isFree && viewer !== null);
                    const empty = paper.questionCount === 0;

                    return (
                      <li
                        key={String(paper._id)}
                        className="flex flex-col rounded-2xl border border-ink-200 bg-white p-6 shadow-soft"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {paper.isFree && <Badge tone="accent">Free</Badge>}
                          {series && (
                            <Link
                              href={`/series/${series.slug}`}
                              className="text-xs font-semibold text-ink-400 underline underline-offset-4 hover:text-ink-700"
                            >
                              {series.title}
                            </Link>
                          )}
                        </div>

                        <h3 className="mt-2 font-display text-lg font-bold text-ink-900">
                          {paper.title}
                        </h3>
                        <p className="mt-1 text-sm text-ink-500">
                          {paper.questionCount} question
                          {paper.questionCount === 1 ? "" : "s"} ·{" "}
                          {paper.durationMinutes} minutes
                        </p>

                        <div className="mt-5 pt-1">
                          {empty ? (
                            <span className="text-sm font-semibold text-ink-400">
                              Questions are being added
                            </span>
                          ) : open ? (
                            <ButtonLink href={`/test/${String(paper._id)}`} size="sm">
                              Start paper
                              <ArrowRight className="size-4" />
                            </ButtonLink>
                          ) : viewer ? (
                            <ButtonLink href="/pricing" size="sm" variant="white">
                              <Lock className="size-3.5" />
                              Subscribers
                            </ButtonLink>
                          ) : (
                            <ButtonLink href="/login" size="sm" variant="white">
                              Log in to start
                            </ButtonLink>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
