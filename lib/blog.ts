import type { Metadata } from "next";

export const SITE_URL = "https://threadbase.sh";

export const SERIES = {
  slug: "threadbase-engineering",
  name: "The Threadbase Engineering Series",
  subtitle: "From Side Project to Threadbase",
  parts: 4,
} as const;

export const SERIES_PATH = `/blog/series/${SERIES.slug}`;
export const RSS_PATH = "/blog/rss.xml";

export interface BlogPost {
  slug: string;
  title: string;
  /** Full <title> when "{title} — Threadbase" runs past ~70 characters. */
  seoTitle?: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  draft: boolean;
  author: string;
  tags: string[];
  seriesPart?: number;
  heroImage?: string;
  heroImageWidths?: number[];
  heroImageAlt?: string;
  ogImage?: string;
  ogImageAlt?: string;
  cta?: { text: string; label: string; href: string };
}

/**
 * Posts a visitor may see, newest first. Drafts show only under `next dev`,
 * so a production build never lists, prerenders, feeds or maps them.
 */
export function visiblePosts<T extends BlogPost>(
  posts: readonly T[],
  includeDrafts = process.env.NODE_ENV === "development",
): T[] {
  return posts
    .filter((post) => includeDrafts || !post.draft)
    .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}

/** Series parts in reading order, from an already-filtered list. */
export function seriesParts<T extends BlogPost>(posts: readonly T[]): T[] {
  return posts
    .filter((post) => post.seriesPart !== undefined)
    .sort((a, b) => (a.seriesPart ?? 0) - (b.seriesPart ?? 0));
}

export function postPath(slug: string): string {
  return `/blog/${slug}`;
}

/** The hero file is 1600 wide; `heroImageWidths` lists siblings named `<stem>-<width><ext>`. */
export const HERO_WIDTH = 1600;
export const HERO_HEIGHT = 900;

/** `srcset` for the post's hero, or undefined when it has only the single file. */
export function heroSrcSet(post: BlogPost): string | undefined {
  const { heroImage, heroImageWidths } = post;
  if (!heroImage || !heroImageWidths?.length) return undefined;
  const dot = heroImage.lastIndexOf(".");
  const file = (width: number) =>
    width === HERO_WIDTH
      ? heroImage
      : `${heroImage.slice(0, dot)}-${width}${heroImage.slice(dot)}`;
  return [...new Set([...heroImageWidths, HERO_WIDTH])]
    .sort((a, b) => a - b)
    .map((width) => `${file(width)} ${width}w`)
    .join(", ");
}

export function partLabel(part: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `Part ${pad(part)} of ${pad(SERIES.parts)}`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function postMetadata(post: BlogPost): Metadata {
  const url = `${SITE_URL}${postPath(post.slug)}`;
  // ponytail: OG size is fixed to the campaign's 1200 × 630 export; add
  // frontmatter fields if a post ever ships a different size.
  const images = post.ogImage
    ? [
        {
          url: post.ogImage,
          width: 1200,
          height: 630,
          alt: post.ogImageAlt ?? post.title,
        },
      ]
    : undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title: post.seoTitle ?? `${post.title} — Threadbase`,
    description: post.description,
    authors: [{ name: post.author }],
    alternates: {
      canonical: url,
      types: { "application/rss+xml": RSS_PATH },
    },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      siteName: "Threadbase",
      locale: "en",
      publishedTime: post.pubDate.toISOString(),
      modifiedTime: post.updatedDate?.toISOString(),
      authors: [post.author],
      tags: post.tags,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images,
    },
  };
}

/**
 * schema.org BlogPosting for a `<script type="application/ld+json">`.
 * `<` is escaped so a title can never close the script tag.
 */
export function postJsonLd(post: BlogPost): string {
  const url = `${SITE_URL}${postPath(post.slug)}`;
  const image = post.ogImage ?? post.heroImage;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url,
    mainEntityOfPage: url,
    datePublished: post.pubDate.toISOString(),
    dateModified: (post.updatedDate ?? post.pubDate).toISOString(),
    inLanguage: "en",
    // ponytail: every post has one author today; move the url to frontmatter when a second author writes
    author: {
      "@type": "Person",
      name: post.author,
      url: "https://www.ronenmars.com/",
    },
    publisher: { "@type": "Organization", name: "Threadbase", url: SITE_URL },
    image: image ? `${SITE_URL}${image}` : undefined,
    keywords: post.tags,
    isPartOf: post.seriesPart
      ? {
          "@type": "CreativeWorkSeries",
          name: SERIES.name,
          url: `${SITE_URL}${SERIES_PATH}`,
        }
      : undefined,
  }).replaceAll("<", "\\u003c");
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** RSS 2.0 for an already-filtered list. */
export function rssXml(posts: readonly BlogPost[]): string {
  const items = posts
    .map((post) => {
      const url = `${SITE_URL}${postPath(post.slug)}`;
      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <description>${escapeXml(post.description)}</description>`,
        `      <dc:creator>${escapeXml(post.author)}</dc:creator>`,
        `      <pubDate>${post.pubDate.toUTCString()}</pubDate>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Threadbase Blog</title>
    <link>${SITE_URL}/blog</link>
    <description>Engineering articles from the team building Threadbase.</description>
    <language>en</language>
    <atom:link href="${SITE_URL}${RSS_PATH}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}
