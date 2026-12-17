import { pageSchema } from "fumadocs-core/source/schema";
import {
  defineCollections,
  defineConfig,
  defineDocs,
} from "fumadocs-mdx/config";
import { z } from "zod";
import { threadbaseCodeTheme } from "./lib/shiki-theme";

export const docs = defineDocs({
  dir: "content/docs",
});

// Articles at /blog. `draft` defaults to true, so a post is public only once
// its frontmatter says `draft: false`. See lib/blog.ts for the filtering.
export const blog = defineCollections({
  type: "doc",
  dir: "content/blog",
  schema: pageSchema.extend({
    seoTitle: z.string().optional(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(true),
    author: z.string().default("Ronen Mars"),
    tags: z.array(z.string()).default([]),
    seriesPart: z.number().int().positive().optional(),
    heroImage: z.string().optional(),
    heroImageWidths: z.array(z.number().int().positive()).optional(),
    heroImageAlt: z.string().optional(),
    ogImage: z.string().optional(),
    ogImageAlt: z.string().optional(),
    cta: z
      .object({ text: z.string(), label: z.string(), href: z.url() })
      .optional(),
  }),
});

export default defineConfig({
  mdxOptions: {
    // Fumadocs emits both theme slots; the `dark` class on <html> picks one.
    rehypeCodeOptions: {
      themes: { light: "github-light-default", dark: threadbaseCodeTheme },
    },
  },
});
