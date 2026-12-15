import { PageHeader } from "@/components/PageHeader";
import { ArticleCard } from "@/components/ArticleCard";
import { PaginationNav } from "@/components/PaginationNav";
import { ISSUE_FULL_VOLUME_PDFS } from "@/features/public-site/static-config";
import { Calendar, FileText, BookOpen } from "lucide-react";
import Link from "next/link";
import type { PublicIssue } from "@/features/public-site/queries";
import {
  getJournalInfo,
  getPublishedArticles,
  getPublishedIssuesPage,
} from "@/features/public-site/queries";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Issues Archive",
  description:
    "Browse all published volumes, issues, and articles of the Etthos Journal of Health, Behavior and Applied Psychology.",
};

interface IssuesPageProps {
  searchParams?: Promise<{ page?: string }>;
}

// Group issues by year
function groupByYear(issueList: PublicIssue[]) {
  const grouped: Record<number, PublicIssue[]> = {};
  for (const issue of issueList) {
    if (!grouped[issue.year]) grouped[issue.year] = [];
    grouped[issue.year]!.push(issue);
  }
  return Object.entries(grouped)
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([year, items]) => ({ year: Number(year), issues: items }));
}

export default async function IssuesPage({ searchParams }: IssuesPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const page = Number.parseInt(resolvedSearchParams?.page || "1", 10);
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;

  const [articles, issuesPage, journalInfo] = await Promise.all([
    getPublishedArticles(),
    getPublishedIssuesPage({ page: safePage, pageSize: 12 }),
    getJournalInfo(),
  ]);
  const issues = issuesPage.items;
  const grouped = groupByYear(issues);

  return (
    <>
      <PageHeader
        title="Issues Archive"
        description={`Browse published articles and complete issues of the ${journalInfo.name}.`}
      />

      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-5xl space-y-16">
          {/* Published Papers Shown Directly */}
          <section>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="journal-kicker mb-2">Current Issue</p>
                <h2 className="journal-heading text-2xl font-bold md:text-3xl">
                  Published Articles
                </h2>
              </div>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-muted-foreground">
                {articles.length} Articles
              </span>
            </div>

            {articles.length > 0 ? (
              <div className="divide-y divide-border/70">
                {articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    variant="list"
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No articles published yet.</p>
              </div>
            )}
          </section>

          {/* Complete Volume / Issue Box(es) at the Bottom */}
          <section className="space-y-10 border-t border-border pt-12">
            <div>
              <p className="journal-kicker mb-2">Complete Volume</p>
              <h2 className="journal-heading text-2xl font-bold md:text-3xl">
                Full Issue PDFs
              </h2>
            </div>

            {grouped.map((yearGroup) => (
              <div key={yearGroup.year}>
                <div className="mb-6 flex items-center gap-4">
                  <h3 className="journal-title text-2xl md:text-3xl">
                    {yearGroup.year}
                  </h3>
                  <div className="h-px bg-border flex-1"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {yearGroup.issues.map((issue) => {
                    const fullVolumePdf = ISSUE_FULL_VOLUME_PDFS[issue.slug];
                    const cardContent = (
                      <>
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="journal-kicker tracking-[0.2em]">
                              Volume {issue.volume}
                            </span>
                            <h4 className="journal-title mt-2 text-xl group-hover:text-secondary transition-colors">
                              Issue {issue.issue}
                            </h4>
                          </div>
                          <BookOpen className="h-5 w-5 text-[hsl(var(--highlight))]" />
                        </div>
                        {issue.title && (
                          <p className="mb-2 text-[15px] leading-7 text-[hsl(var(--ink-soft))]">
                            {issue.title}
                          </p>
                        )}
                        <div className="journal-meta mb-4 flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5" />
                          {issue.month} {issue.year}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-muted-foreground">
                            {issue.articleCount} Articles
                          </span>
                          <span className="text-xs text-secondary font-medium group-hover:underline">
                            {fullVolumePdf
                              ? "View Full Volume PDF →"
                              : "View Issue →"}
                          </span>
                        </div>
                      </>
                    );

                    const cardClassName =
                      "group journal-panel block p-6 transition-all duration-300 hover:-translate-y-1 hover:border-secondary/25 hover:shadow-[0_24px_60px_-45px_rgba(19,34,56,0.32)]";

                    return fullVolumePdf ? (
                      <a
                        key={issue.slug}
                        href={fullVolumePdf}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cardClassName}
                      >
                        {cardContent}
                      </a>
                    ) : (
                      <Link
                        key={issue.slug}
                        href={`/issues/${issue.slug}`}
                        className={cardClassName}
                      >
                        {cardContent}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            {issues.length === 0 && (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="journal-heading mb-2 text-xl font-bold">
                  No Issues Published Yet
                </h3>
                <p className="text-muted-foreground text-sm">
                  The first issue is currently in preparation.
                </p>
              </div>
            )}

            <PaginationNav
              basePath="/issues"
              page={issuesPage.page}
              totalPages={issuesPage.totalPages}
            />
          </section>
        </div>
      </div>
    </>
  );
}
