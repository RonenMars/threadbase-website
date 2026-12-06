import type { MetadataRoute } from "next";
import { defaultLocale, locales } from "@/i18n/locales";
import {
  postPath,
  SERIES_PATH,
  seriesParts,
  SITE_URL,
  visiblePosts,
} from "@/lib/blog";
import { blogPosts, source } from "@/lib/source";

/**
 * Indexable pages under `app/[locale]`. `/lp` and `/lp/beta` are noindex
 * landing pages and stay out. tests/sitemap.test.ts fails when a page
 * directory is added without updating this list (or SITEMAP_EXCLUDED).
 */
export const LOCALE_PAGES = [
  "",
  "/android-beta",
  "/betas",
  "/privacy-policy",
  "/solutions",
  "/support",
] as const;

export const SITEMAP_EXCLUDED = ["/lp", "/lp/beta"] as const;

export function localeUrl(locale: string, path: string): string {
  return `${SITE_URL}${locale === defaultLocale ? "" : `/${locale}`}${path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = visiblePosts(blogPosts);

  const pages = LOCALE_PAGES.map((path) => ({
    url: localeUrl(defaultLocale, path),
    alternates: {
      languages: Object.fromEntries(
        locales.map((locale) => [locale, localeUrl(locale, path)]),
      ),
    },
  }));

  const docs = source
    .getPages()
    .map((page) => ({ url: `${SITE_URL}${page.url}` }));

  const blog =
    posts.length === 0
      ? []
      : [
          { url: `${SITE_URL}/blog` },
          ...(seriesParts(posts).length > 0
            ? [{ url: `${SITE_URL}${SERIES_PATH}` }]
            : []),
          ...posts.map((post) => ({
            url: `${SITE_URL}${postPath(post.slug)}`,
            lastModified: post.updatedDate ?? post.pubDate,
          })),
        ];

  return [...pages, ...docs, ...blog];
}
