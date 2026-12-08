import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import {
  formatDate,
  partLabel,
  postPath,
  RSS_PATH,
  SITE_URL,
  visiblePosts,
} from "@/lib/blog";
import { blogPosts } from "@/lib/source";

export const metadata: Metadata = {
  title: "Blog — Threadbase",
  description: "Engineering articles from the team building Threadbase.",
  alternates: {
    canonical: `${SITE_URL}/blog`,
    types: { "application/rss+xml": RSS_PATH },
  },
};

export default function BlogIndexPage(): React.JSX.Element {
  const posts = visiblePosts(blogPosts);
  // No public post yet: /blog stays a 404 rather than an empty page.
  if (posts.length === 0) notFound();

  return (
    <PageShell
      kicker="Blog"
      heading="Threadbase Engineering"
      description="Engineering articles from the team building Threadbase."
    >
      <ul className="mt-12 flex flex-col gap-6">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link
              className="block rounded-2xl border border-border-hairline bg-tint/2 p-6 transition-colors hover:border-border-hover"
              href={postPath(post.slug)}
            >
              {post.seriesPart ? (
                <p className="section-kicker mb-2 text-xs font-semibold uppercase text-muted">
                  {partLabel(post.seriesPart)}
                </p>
              ) : null}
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
                {post.draft ? " · Draft" : null}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
