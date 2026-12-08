import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineTOC } from "fumadocs-ui/components/inline-toc";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { PageShell } from "@/components/PageShell";
import {
  formatDate,
  HERO_HEIGHT,
  HERO_WIDTH,
  heroSrcSet,
  partLabel,
  postJsonLd,
  postMetadata,
  postPath,
  SERIES,
  SERIES_PATH,
  seriesParts,
  visiblePosts,
} from "@/lib/blog";
import { blogPosts } from "@/lib/source";

type PageProps = Readonly<{ params: Promise<{ slug: string }> }>;

// Only prerendered slugs exist; anything else, drafts included, is a 404.
export const dynamicParams = false;

function findPost(slug: string) {
  return visiblePosts(blogPosts).find((post) => post.slug === slug);
}

export function generateStaticParams(): Array<{ slug: string }> {
  return visiblePosts(blogPosts).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const post = findPost((await params).slug);
  if (!post) notFound();
  return postMetadata(post);
}

export default async function BlogPostPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const post = findPost((await params).slug);
  if (!post) notFound();

  const MDX = post.body;
  const parts = post.seriesPart ? seriesParts(visiblePosts(blogPosts)) : [];
  const index = parts.findIndex((part) => part.slug === post.slug);
  const previous = index > 0 ? parts[index - 1] : undefined;
  const next = index >= 0 ? parts[index + 1] : undefined;

  return (
    <PageShell
      kicker=""
      heading={post.title}
      description={post.description}
      header={
        <header>
          {post.seriesPart ? (
            <p className="section-kicker mb-4 text-xs font-semibold uppercase text-muted">
              <Link className="hover:text-secondary" href={SERIES_PATH}>
                {SERIES.name}
              </Link>{" "}
              · {partLabel(post.seriesPart)}
            </p>
          ) : null}
          <h1 className="text-balance text-4xl font-semibold tracking-tighter text-primary sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-6 text-lg leading-8 text-secondary">
            {post.description}
          </p>
          <p className="mt-6 text-sm text-muted">
            By {post.author} · Published by Threadbase ·{" "}
            <time dateTime={post.pubDate.toISOString()}>
              {formatDate(post.pubDate)}
            </time>
            {post.draft ? " · Draft, not published" : null}
          </p>
        </header>
      }
    >
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON from our own frontmatter, `<` escaped by postJsonLd
        dangerouslySetInnerHTML={{ __html: postJsonLd(post) }}
      />
      {post.heroImage ? (
        // A plain <img> serves the approved files byte for byte: next/image
        // either re-encodes them or, unoptimized, drops srcset. The slot is
        // the article width, `.container-shell` max 78rem (1248px) inside
        // main's padding. ponytail: 16:9 size fixed to the campaign export.
        // biome-ignore lint/performance/noImgElement: next/image cannot serve these files with srcset
        <img // eslint-disable-line @next/next/no-img-element
          alt={post.heroImageAlt ?? ""}
          className="mt-10 h-auto w-full rounded-2xl"
          decoding="async"
          fetchPriority="high"
          height={HERO_HEIGHT}
          sizes="(min-width: 1328px) 1248px, calc(100vw - 48px)"
          src={post.heroImage}
          srcSet={heroSrcSet(post)}
          width={HERO_WIDTH}
        />
      ) : null}

      <div className="prose mt-10 max-w-none">
        {post.toc.filter((item) => item.depth === 2).length >= 3 ? (
          <InlineTOC items={post.toc} />
        ) : null}
        <MDX components={defaultMdxComponents} />
      </div>

      {post.cta ? (
        <aside className="mt-12 rounded-2xl border border-border-hairline bg-tint/2 p-6">
          <p className="leading-7 text-secondary">{post.cta.text}</p>
          <a
            className="mt-4 inline-block font-medium text-accent transition-colors hover:text-accent-hover"
            href={post.cta.href}
          >
            {post.cta.label}
          </a>
        </aside>
      ) : null}

      {parts.length > 0 ? (
        <nav
          aria-label={SERIES.name}
          className="mt-12 flex flex-col gap-3 border-t border-border-hairline pt-8 text-sm sm:flex-row sm:justify-between"
        >
          {previous ? (
            <Link className="text-accent" href={postPath(previous.slug)}>
              ← {previous.title}
            </Link>
          ) : (
            <span />
          )}
          <Link className="text-secondary" href={SERIES_PATH}>
            All parts
          </Link>
          {next ? (
            <Link className="text-accent" href={postPath(next.slug)}>
              {next.title} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </PageShell>
  );
}
