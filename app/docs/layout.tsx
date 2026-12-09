import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import { Analytics } from "@/components/Analytics";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { DocsSearchDialog } from "@/components/DocsSearchDialog";
import { ThemeScript } from "@/components/ThemeScript";
import { ThemeToggle } from "@/components/ThemeToggle";
import { fontVariables } from "@/lib/fonts";
import { source } from "@/lib/source";
import en from "@/locales/en.json";

type DocsLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

/**
 * Docs are English-only, so they live outside `app/[locale]` and bypass the
 * next-intl proxy (see `proxy.ts`). Like `app/not-found.tsx`, this route has
 * no locale layout above it and supplies its own <html>/<body>.
 * Fumadocs' own theme provider and switch are off: the site's theme script and
 * `ThemeToggle` drive the `light`/`dark` class on <html> instead, so the docs
 * share the choice stored by the rest of the site.
 */
export default function Layout({
  children,
}: DocsLayoutProps): React.JSX.Element {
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
      <body className="flex min-h-screen flex-col bg-bg-primary font-sans text-primary antialiased">
        <RootProvider
          theme={{ enabled: false }}
          search={{ SearchDialog: DocsSearchDialog }}
        >
          <DocsLayout
            nav={{ title: "Threadbase Docs", url: "/docs" }}
            links={[
              { text: "threadbase.sh", url: "/" },
              {
                type: "custom",
                children: <ThemeToggle labels={en.themeSwitcher} />,
              },
              {
                type: "custom",
                children: (
                  <CookieSettingsButton
                    className="text-sm text-secondary transition-colors hover:text-primary"
                    label={en.consent.settings}
                  />
                ),
              },
            ]}
            themeSwitch={{ enabled: false }}
            tree={source.getPageTree()}
          >
            {children}
          </DocsLayout>
        </RootProvider>
        <Analytics privacyHref="/privacy-policy" text={en.consent} />
      </body>
    </html>
  );
}
