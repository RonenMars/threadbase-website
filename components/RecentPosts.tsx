"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  type BlogPost,
  formatDate,
  partLabel,
  postPath,
  RSS_PATH,
} from "@/lib/blog";

export type RecentPost = Pick<
  BlogPost,
  "slug" | "title" | "description" | "pubDate" | "seriesPart" | "heroImage"
>;

const CARD =
  "rounded-2xl border border-border-hairline bg-tint/2 transition-colors hover:border-border-hover";

function PostDate({ date }: { date: Date }): React.JSX.Element {
  return (
    <time className="text-sm text-muted" dateTime={date.toISOString()}>
      {formatDate(date)}
    </time>
  );
}

/**
 * The newest post as a card, then the rest as compact rows. The blog is
 * English-only, so the post text keeps `lang="en" dir="ltr"` on localized pages.
 */
export function RecentPosts({
  posts,
}: {
  posts: RecentPost[];
}): React.JSX.Element | null {
  const t = useTranslations("home.recentPosts");
  const [featured, ...rest] = posts;
  if (!featured) return null;

  return (
    <section className="px-6 py-16 sm:px-8 lg:px-10" id="blog">
      <div className="container-shell">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="section-kicker text-xs font-semibold uppercase text-muted">
              {t("kicker")}
            </p>
            <h2 className="text-balance text-3xl font-semibold tracking-tighter text-primary sm:text-4xl">
              {t("heading")}
            </h2>
          </div>
          <div className="flex items-center gap-5 text-sm text-secondary">
            <a className="transition-colors hover:text-primary" href={RSS_PATH}>
              RSS
            </a>
            <Link
              className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
              href="/blog"
            >
              {t("allArticles")}
              <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>

        <div className="space-y-4 text-start" dir="ltr" lang="en">
          <Link
            className={`${CARD} grid overflow-hidden lg:grid-cols-[3fr_2fr]`}
            href={postPath(featured.slug)}
          >
            {featured.heroImage ? (
              <div className="relative aspect-video">
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  sizes="(min-width: 1024px) 60vw, 100vw"
                  src={featured.heroImage}
                />
              </div>
            ) : null}
            <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
              {featured.seriesPart ? (
                <p className="section-kicker text-xs font-semibold uppercase text-muted">
                  {partLabel(featured.seriesPart)}
                </p>
              ) : null}
              <h3 className="text-xl font-semibold tracking-[-0.03em] text-primary">
                {featured.title}
              </h3>
              <p className="leading-7 text-secondary">{featured.description}</p>
              <PostDate date={featured.pubDate} />
            </div>
          </Link>

          {rest.length > 0 ? (
            <ul className="space-y-3">
              {rest.map((post) => (
                <li key={post.slug}>
                  <Link
                    className={`${CARD} flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6`}
                    href={postPath(post.slug)}
                  >
                    <span className="font-semibold text-primary">
                      {post.title}
                    </span>
                    <PostDate date={post.pubDate} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
