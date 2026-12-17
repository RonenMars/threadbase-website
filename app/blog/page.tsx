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
      <section>
        <SectionHeading>About this blog</SectionHeading>
        <div className="mt-6 space-y-4 leading-7 text-secondary">
          <p>
            This is where the team building Threadbase writes about how it is
            made. Threadbase streams Claude Code, Codex and GitHub Copilot CLI
            sessions from your own computers to your phone or browser, so you
            can answer an agent&apos;s question, approve a tool call or send the
            next prompt without sitting at your desk. The articles go behind the
            product: the decisions, the problems that took longest to solve, and
            the detours along the way.
          </p>
          <p>
            The first set of articles is{" "}
            <Link
              className="text-primary underline underline-offset-4"
              href={SERIES_PATH}
            >
              {SERIES.name}
            </Link>
            , four parts by Ronen Mars on how Threadbase started, how it works,
            what was hard, and how it is used day to day. New articles are
            listed here when they are published.
          </p>
          <p>
            Threadbase touches a lot of ground for a small app: a streamer that
            runs next to coding agents on macOS, Linux and Windows, apps for
            iPhone, Android and the browser, end-to-end encryption between them,
            and the work of following sessions that live in terminals and log
            files. Those are the subjects you can expect here, written by the
            people who built them.
          </p>
          <p>
            Follow along with the{" "}
            <a
              className="text-primary underline underline-offset-4"
              href={RSS_PATH}
            >
              RSS feed
            </a>
            , or set Threadbase up yourself with the{" "}
            <Link
              className="text-primary underline underline-offset-4"
              href="/docs"
            >
              documentation
            </Link>
            : install the streamer on the computer where your agents run, then
            pair the app with the QR code it prints.
          </p>
        </div>
      </section>
    </PageShell>
  );
}
