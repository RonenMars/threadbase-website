import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AndroidBetaPage from "@/app/[locale]/android-beta/page";
import { ANDROID_BETA_LINKS } from "@/lib/content";
import enTranslations from "@/locales/en.json";
import { renderWithIntl } from "@/tests/test-utils";

const EN = { params: Promise.resolve({ locale: "en" as const }) };

describe("AndroidBetaPage", () => {
  it("renders the page heading and eyebrow", async () => {
    renderWithIntl(await AndroidBetaPage(EN));
    expect(
      screen.getByRole("heading", { name: /android beta/i, level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(enTranslations.pages.androidBeta.eyebrow),
    ).toBeInTheDocument();
  });

  it("renders all four ordered steps in order", async () => {
    renderWithIntl(await AndroidBetaPage(EN));
    const stepHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(stepHeadings).toHaveLength(
      enTranslations.pages.androidBeta.steps.length,
    );
    enTranslations.pages.androidBeta.steps.forEach((step, idx) => {
      expect(stepHeadings[idx]).toHaveTextContent(step.title);
    });
  });

  it("links to the Google Group join URL with the canonical href", async () => {
    renderWithIntl(await AndroidBetaPage(EN));
    const groupLink = screen.getByRole("link", {
      name: /join the testers group/i,
    });
    expect(groupLink).toHaveAttribute("href", ANDROID_BETA_LINKS.groupUrl);
    expect(groupLink).toHaveAttribute("target", "_blank");
    expect(groupLink).toHaveAttribute(
      "rel",
      expect.stringContaining("noopener"),
    );
  });

  it("links to the Play Store opt-in URL", async () => {
    renderWithIntl(await AndroidBetaPage(EN));
    const playLink = screen.getByRole("link", { name: /open in google play/i });
    expect(playLink).toHaveAttribute("href", ANDROID_BETA_LINKS.playUrl);
  });

  it("describes the App not available fallback condition", async () => {
    renderWithIntl(await AndroidBetaPage(EN));
    expect(screen.getByText(/app not available/i)).toBeInTheDocument();
  });

  it("answers every Android beta question under its heading", async () => {
    renderWithIntl(await AndroidBetaPage(EN));
    const { faqHeading, faq } = enTranslations.pages.androidBeta;
    expect(
      screen.getByRole("heading", { name: faqHeading, level: 2 }),
    ).toBeInTheDocument();
    for (const { question, answer } of faq) {
      expect(screen.getByText(question)).toBeInTheDocument();
      expect(screen.getByText(answer)).toBeInTheDocument();
    }
  });
});
