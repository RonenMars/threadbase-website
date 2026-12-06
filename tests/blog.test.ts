import { describe, expect, it } from "vitest";

import {
  type BlogPost,
  partLabel,
  postMetadata,
  rssXml,
  seriesParts,
  visiblePosts,
} from "@/lib/blog";

function post(overrides: Partial<BlogPost>): BlogPost {
  return {
    slug: "a-post",
    title: "A post",
    description: "About a post.",
    pubDate: new Date("2026-12-01T00:00:00Z"),
    draft: false,
    author: "Ronen Mars",
    tags: [],
    ...overrides,
  };
}

describe("visiblePosts", () => {
  const draft = post({ slug: "draft", draft: true });
  const older = post({ slug: "older", pubDate: new Date("2026-01-01") });
  const newer = post({ slug: "newer", pubDate: new Date("2026-06-01") });

  it("hides drafts outside development", () => {
    expect(visiblePosts([draft, older]).map((p) => p.slug)).toEqual(["older"]);
  });

  it("shows drafts when asked to", () => {
    expect(visiblePosts([draft], true).map((p) => p.slug)).toEqual(["draft"]);
  });

  it("sorts newest first", () => {
    expect(visiblePosts([older, newer]).map((p) => p.slug)).toEqual([
      "newer",
      "older",
    ]);
  });
});

describe("seriesParts", () => {
  it("keeps series posts only, in part order", () => {
    const parts = seriesParts([
      post({ slug: "two", seriesPart: 2 }),
      post({ slug: "loose" }),
      post({ slug: "one", seriesPart: 1 }),
    ]);
    expect(parts.map((p) => p.slug)).toEqual(["one", "two"]);
  });
});

describe("partLabel", () => {
  it("matches the campaign's part label", () => {
    expect(partLabel(1)).toBe("Part 01 of 04");
  });
});

describe("postMetadata", () => {
  const meta = postMetadata(
    post({
      slug: "i-just-wanted-to-find-my-claude-code-sessions",
      ogImage: "/blog/threadbase-01/og.png",
      ogImageAlt: "Series card",
      tags: ["engineering"],
    }),
  );

  it("points the canonical at threadbase.sh", () => {
    expect(meta.alternates?.canonical).toBe(
      "https://threadbase.sh/blog/i-just-wanted-to-find-my-claude-code-sessions",
    );
  });

  it("is an article by the author, published by Threadbase", () => {
    expect(meta.openGraph).toMatchObject({
      type: "article",
      siteName: "Threadbase",
      authors: ["Ronen Mars"],
      publishedTime: "2026-12-01T00:00:00.000Z",
    });
    expect(meta.authors).toEqual([{ name: "Ronen Mars" }]);
  });

  it("uses the 1200 × 630 card for Open Graph and X", () => {
    const image = {
      url: "/blog/threadbase-01/og.png",
      width: 1200,
      height: 630,
      alt: "Series card",
    };
    expect(meta.openGraph?.images).toEqual([image]);
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      images: [image],
    });
  });

  it("leaves images unset without an ogImage, so the site default applies", () => {
    expect(postMetadata(post({})).openGraph?.images).toBeUndefined();
  });
});

describe("rssXml", () => {
  const xml = rssXml([post({ title: "Tom & Jerry <3", slug: "tj" })]);

  it("escapes text", () => {
    expect(xml).toContain("<title>Tom &amp; Jerry &lt;3</title>");
  });

  it("links each item by its canonical URL", () => {
    expect(xml).toContain("<link>https://threadbase.sh/blog/tj</link>");
    expect(xml).toContain(
      '<guid isPermaLink="true">https://threadbase.sh/blog/tj</guid>',
    );
  });

  it("names the author and the RFC 822 date", () => {
    expect(xml).toContain("<dc:creator>Ronen Mars</dc:creator>");
    expect(xml).toContain("<pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>");
  });

  it("has a self link and no items for an empty list", () => {
    const empty = rssXml([]);
    expect(empty).toContain(
      'href="https://threadbase.sh/blog/rss.xml" rel="self"',
    );
    expect(empty).not.toContain("<item>");
  });
});
