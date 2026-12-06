import { loader } from "fumadocs-core/source";
import { blog, docs } from "@/.source/server";

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
});

/** Every post in content/blog, drafts included; filter with `visiblePosts`. */
export const blogPosts = blog.map((entry) => ({
  ...entry,
  slug: entry.info.path.replace(/\.mdx?$/, ""),
}));
