import type { Metadata } from "next";
import { defaultLocale, locales, type Locale } from "@/i18n/locales";
import { SITE_URL } from "@/lib/blog";

export { SITE_URL };

/** Public URL of a localized page; `as-needed` prefixing leaves the default locale bare. */
export function localizedUrl(locale: Locale, path: string): string {
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  return `${SITE_URL}${prefix}${path}` || SITE_URL;
}

/** Canonical plus hreflang alternates for a page that exists in every locale. */
export function localeAlternates(
  locale: Locale,
  path: string,
): NonNullable<Metadata["alternates"]> {
  return {
    canonical: localizedUrl(locale, path),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, localizedUrl(l, path)])),
      "x-default": localizedUrl(defaultLocale, path),
    },
  };
}
