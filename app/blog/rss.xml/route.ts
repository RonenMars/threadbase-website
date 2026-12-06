import { rssXml, visiblePosts } from "@/lib/blog";
import { blogPosts } from "@/lib/source";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(rssXml(visiblePosts(blogPosts)), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
