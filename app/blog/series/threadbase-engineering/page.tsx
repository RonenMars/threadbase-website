import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { SectionHeading } from "@/components/SectionHeading";
import {
  formatDate,
  partLabel,
  postPath,
  RSS_PATH,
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
      <section>
        <SectionHeading>About the series</SectionHeading>
        <div className="mt-6 space-y-4 leading-7 text-secondary">
          <p>
            {SERIES.name} follows Threadbase from a side project to the app it
            is now, told by Ronen Mars, the engineer who builds it. It began
            with one lost Claude Code session in a pile of git worktrees, and
            grew into a streamer that runs next to your coding agents and an app
            for iPhone, Android and the browser that talks to it.
          </p>
          <p>
            There are four parts. The first tells how it started. The ones after
            it cover how Threadbase works, what was hard to get right, and how
            it is used day to day. Each part stands on its own, but they read
            best in order.
          </p>
          <p>
            The series is written for developers who run coding agents such as
            Claude Code or Codex and want to keep an eye on them away from the
            desk, and for anyone curious what it takes to build a tool like this
            as a side project: the shortcuts that paid off, the ones that did
            not, and what changed once other people started using it.
          </p>
          <p>
            Parts appear on this page as they are published. Subscribe to the{" "}
            <a
              className="text-primary underline underline-offset-4"
              href={RSS_PATH}
            >
              RSS feed
            </a>{" "}
            to hear about the next one, or try Threadbase yourself: it is free,
            with a public TestFlight beta on iOS and a Google Play beta on
            Android that anyone can join. The{" "}
            <Link
              className="text-primary underline underline-offset-4"
              href="/docs"
            >
              documentation
            </Link>{" "}
            walks through installing the streamer and pairing the app.
          </p>
        </div>
      </section>
    </PageShell>
  );
}
