import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import enTranslations from "@/locales/en.json";
import { renderWithIntl } from "@/tests/test-utils";

vi.mock("@/i18n/routing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/i18n/routing")>()),
  usePathname: () => "/blog/a-post",
  getPathname: ({ href, locale }: { href: string; locale: string }) =>
    locale === "en" ? href : `/${locale}${href === "/" ? "" : href}`,
}));

describe("LanguageSwitcher on an English-only page", () => {
  it("keeps English on the page and sends other locales home", () => {
    renderWithIntl(<LanguageSwitcher />);
    const { localeLabels } = enTranslations.languageSwitcher;
    expect(screen.getByRole("link", { name: localeLabels.en })).toHaveAttribute(
      "href",
      "/blog/a-post",
    );
    expect(screen.getByRole("link", { name: localeLabels.ar })).toHaveAttribute(
      "href",
      "/ar",
    );
  });
});
