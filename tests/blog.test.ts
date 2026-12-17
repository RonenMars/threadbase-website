import { describe, expect, it } from "vitest";

import {
  type BlogPost,
  heroSrcSet,
  partLabel,
  postJsonLd,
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

  it("uses seoTitle for <title> when set, keeping the full title for cards", () => {
    expect(postMetadata(post({})).title).toBe("A post — Threadbase");
    const short = postMetadata(post({ seoTitle: "Short — Threadbase" }));
    expect(short.title).toBe("Short — Threadbase");
    expect(short.openGraph?.title).toBe("A post");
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

describe("heroSrcSet", () => {
  it("lists each width as a sibling file, with the 1600 hero itself, narrowest first", () => {
    expect(
      heroSrcSet(
        post({
          heroImage: "/blog/x/hero.webp",
          heroImageWidths: [3200, 640, 1280],
        }),
      ),
    ).toBe(
      "/blog/x/hero-640.webp 640w, /blog/x/hero-1280.webp 1280w, /blog/x/hero.webp 1600w, /blog/x/hero-3200.webp 3200w",
    );
  });

  it("is undefined without widths, so the page serves the single hero", () => {
    expect(
      heroSrcSet(post({ heroImage: "/blog/x/hero.webp" })),
    ).toBeUndefined();
  });
});

describe("postJsonLd", () => {
  it("describes the post as a BlogPosting by its author, published by Threadbase", () => {
    const data = JSON.parse(
      postJsonLd(
        post({
          seriesPart: 1,
          tags: ["threadbase"],
          ogImage: "/blog/x/og.png",
          updatedDate: new Date("2026-12-02T00:00:00Z"),
        }),
      ),
    );
    expect(data).toMatchObject({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: "A post",
      url: "https://threadbase.sh/blog/a-post",
      mainEntityOfPage: "https://threadbase.sh/blog/a-post",
      datePublished: "2026-12-01T00:00:00.000Z",
      dateModified: "2026-12-02T00:00:00.000Z",
      author: {
        "@type": "Person",
        name: "Ronen Mars",
        url: "https://www.ronenmars.com/",
      },
      publisher: { "@type": "Organization", name: "Threadbase" },
      image: "https://threadbase.sh/blog/x/og.png",
      keywords: ["threadbase"],
      isPartOf: {
        "@type": "CreativeWorkSeries",
        name: "The Threadbase Engineering Series",
        url: "https://threadbase.sh/blog/series/threadbase-engineering",
      },
    });
  });

  it("falls back to the publish date and leaves out the series when there is none", () => {
    const data = JSON.parse(postJsonLd(post({})));
    expect(data.dateModified).toBe(data.datePublished);
    expect(data.isPartOf).toBeUndefined();
    expect(data.image).toBeUndefined();
  });

  it("cannot close its script tag", () => {
    const json = postJsonLd(post({ title: "</script><script>alert(1)" }));
    expect(json).not.toContain("<");
    expect(JSON.parse(json).headline).toBe("</script><script>alert(1)");
  });
});
