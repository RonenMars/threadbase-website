"use client";

import { NextIntlClientProvider } from "next-intl";
import { NavMenu } from "@/components/NavMenu";
import { ThemeScript } from "@/components/ThemeScript";
import translations from "@/locales/en.json";
import { fontVariables } from "@/lib/fonts";

/**
 * The blog is English-only, so like `/docs` it lives outside `app/[locale]`,
 * bypasses the next-intl proxy (see `proxy.ts`) and supplies its own
 * <html>/<body>. One URL per article keeps canonicals simple.
 *
 * A Client Component for the same reason as `app/not-found.tsx`: the intl
 * provider would read request state on the server and opt every blog page
 * out of static rendering. NavMenu and Footer need the provider.
 */
export default function BlogLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html
      className={`font-sans ${fontVariables}`}
      dir="ltr"
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="bg-bg-primary font-sans text-primary antialiased">
        <NextIntlClientProvider
          locale="en"
          messages={translations}
          timeZone="UTC"
        >
          <NavMenu />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
