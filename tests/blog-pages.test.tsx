import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BlogPost } from "@/lib/blog";

import nextConfig from "../next.config";
import { config as proxyConfig } from "../proxy";

type Entry = BlogPost & { body: () => null; toc: [] };

const posts: Entry[] = [];

vi.mock("next-intl/middleware", () => ({ default: () => () => null }));

vi.mock("@/lib/source", () => ({
  blogPosts: posts,
  source: { getPages: () => [{ url: "/docs" }] },
}));

function entry(overrides: Partial<BlogPost>): Entry {
  return {
    slug: "published",
    title: "Published",
    description: "Live.",
    pubDate: new Date("2026-12-01T00:00:00Z"),
    draft: false,
    author: "Ronen Mars",
    tags: [],
    body: () => null,
    toc: [],
    ...overrides,
  };
}

const draft = entry({
  slug: "future-part",
  title: "Secret",
  draft: true,
  seriesPart: 2,
});
const live = entry({ slug: "published", seriesPart: 1 });

beforeEach(() => {
  posts.length = 0;
});

describe("unpublished posts stay private", () => {
  it("prerenders no draft slug", async () => {
    posts.push(draft, live);
    const { generateStaticParams, dynamicParams } = await import(
      "@/app/blog/[slug]/page"
    );
    expect(generateStaticParams()).toEqual([{ slug: "published" }]);
    expect(dynamicParams).toBe(false);
  });

  it("404s a draft article", async () => {
    posts.push(draft);
    const { default: Page } = await import("@/app/blog/[slug]/page");
    await expect(
      Page({ params: Promise.resolve({ slug: "future-part" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("404s the listing and the series page while only drafts exist", async () => {
    posts.push(draft);
    const { default: Index } = await import("@/app/blog/page");
    const { default: Series } = await import(
      "@/app/blog/series/threadbase-engineering/page"
    );
    expect(() => Index()).toThrow("NEXT_NOT_FOUND");
    expect(() => Series()).toThrow("NEXT_NOT_FOUND");
  });

  it("keeps drafts out of the feed", async () => {
    posts.push(draft, live);
    const { GET } = await import("@/app/blog/rss.xml/route");
    const xml = await GET().text();
    expect(xml).toContain("/blog/published");
    expect(xml).not.toContain("future-part");
    expect(xml).not.toContain("Secret");
  });
});

describe("sitemap", () => {
  it("lists published blog URLs and no drafts", async () => {
    posts.push(draft, live);
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = sitemap().map((item) => item.url);
    expect(urls).toContain("https://threadbase.sh/blog");
    expect(urls).toContain(
      "https://threadbase.sh/blog/series/threadbase-engineering",
    );
    expect(urls).toContain("https://threadbase.sh/blog/published");
    expect(urls.join()).not.toContain("future-part");
  });

  it("omits the blog entirely while nothing is published", async () => {
    posts.push(draft);
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = sitemap().map((item) => item.url);
    expect(urls.some((url) => url.includes("/blog"))).toBe(false);
    expect(urls).toContain("https://threadbase.sh");
    expect(urls).toContain("https://threadbase.sh/docs");
  });

  it("gives each page its locale alternates, default locale unprefixed", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const support = sitemap().find(
      (item) => item.url === "https://threadbase.sh/support",
    );
    expect(support?.alternates?.languages).toEqual({
      en: "https://threadbase.sh/support",
      ru: "https://threadbase.sh/ru/support",
      he: "https://threadbase.sh/he/support",
      ar: "https://threadbase.sh/ar/support",
    });
  });

  it("covers every page under app/[locale]", async () => {
    const { LOCALE_PAGES, SITEMAP_EXCLUDED } = await import("@/app/sitemap");
    const root = join(__dirname, "../app/[locale]");
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (name === "page.tsx") {
          const rel = relative(root, dir);
          found.push(rel ? `/${rel}` : "");
        }
      }
    };
    walk(root);
    expect([...LOCALE_PAGES, ...SITEMAP_EXCLUDED].sort()).toEqual(found.sort());
  });
});

describe("routing", () => {
  it("keeps /blog out of the locale proxy", () => {
    const matcher = new RegExp(`^${proxyConfig.matcher}$`);
    expect(matcher.test("/blog")).toBe(false);
    expect(matcher.test("/blog/some-post")).toBe(false);
    expect(matcher.test("/support")).toBe(true);
  });

  it("redirects locale-prefixed blog paths to the one English URL", async () => {
    if (typeof nextConfig.redirects !== "function")
      throw new Error("no redirects");
    const redirect = (await nextConfig.redirects()).find((r) =>
      r.source.endsWith("/blog/:path*"),
    );
    expect(redirect?.destination).toBe("/blog/:path*");
    expect(redirect?.permanent).toBe(false);
  });
});
