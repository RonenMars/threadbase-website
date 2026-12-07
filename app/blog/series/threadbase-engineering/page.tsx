import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import {
  formatDate,
  partLabel,
  postPath,
  SERIES,
  SERIES_PATH,
  seriesParts,
  SITE_URL,
  visiblePosts,
} from "@/lib/blog";
import { blogPosts } from "@/lib/source";

export const metadata: Metadata = {
  title: `${SERIES.name} — Threadbase`,
  description: `${SERIES.subtitle}. By Ronen Mars, published by Threadbase.`,
  alternates: { canonical: `${SITE_URL}${SERIES_PATH}` },
};

export default function SeriesPage(): React.JSX.Element {
  // Only published parts are listed, so titles of future parts stay private.
  const parts = seriesParts(visiblePosts(blogPosts));
  if (parts.length === 0) notFound();

  return (
    <PageShell
      kicker={SERIES.subtitle}
      heading={SERIES.name}
      description="By Ronen Mars. Published by Threadbase."
    >
      <ol className="mt-12 flex flex-col gap-6">
        {parts.map((post) => (
          <li key={post.slug}>
            <Link
              className="block rounded-2xl border border-border-hairline bg-tint/2 p-6 transition-colors hover:border-border-hover"
              href={postPath(post.slug)}
            >
              <p className="section-kicker mb-2 text-xs font-semibold uppercase text-muted">
                {partLabel(post.seriesPart ?? 0)}
              </p>
              <h2 className="text-xl font-semibold tracking-[-0.03em] text-primary">
                {post.title}
              </h2>
              <p className="mt-2 leading-7 text-secondary">
                {post.description}
              </p>
              <p className="mt-3 text-sm text-muted">
                <time dateTime={post.pubDate.toISOString()}>
                  {formatDate(post.pubDate)}
                </time>
              </p>
            </Link>
          </li>
        ))}
      </ol>
    </PageShell>
  );
}
