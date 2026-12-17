import { NextIntlClientProvider } from "next-intl";
import type { Locale } from "@/i18n/routing";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";
import he from "@/locales/he.json";
import ru from "@/locales/ru.json";

const MESSAGES = { ar, en, he, ru } as Record<Locale, typeof en>;

type PageNamespace = "home" | "lp" | "betas" | "androidBeta";

/**
 * Messages for client components. Every page inlines them in its HTML, so the
 * layout passes only what all pages use, and a page that needs its own
 * namespace wraps its content in a second provider with `include`. Namespaces
 * only server components read (metadata, pages.privacy, pages.support,
 * pages.solutions) are never sent. The locale comes in as a prop, because
 * reading it from the request would make the static pages dynamic.
 */
export function ClientMessages({
  locale,
  include = [],
  children,
}: {
  locale: Locale;
  include?: PageNamespace[];
  children: React.ReactNode;
}): React.JSX.Element {
  const {
    metadata: _metadata,
    home,
    pages: {
      privacy: _privacy,
      support: _support,
      solutions: _solutions,
      lp,
      betas,
      androidBeta,
      ...sharedPages
    },
    ...shared
  } = MESSAGES[locale];
  const own = { lp, betas, androidBeta };
  const messages = {
    ...shared,
    ...(include.includes("home") ? { home } : {}),
    pages: {
      ...sharedPages,
      ...Object.fromEntries(
        include.flatMap((name) => (name === "home" ? [] : [[name, own[name]]])),
      ),
    },
  };

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
