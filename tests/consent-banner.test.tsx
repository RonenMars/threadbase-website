import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import en from "@/locales/en.json";

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllEnvs();
  vi.resetModules();
});

function GoogleAnalytics() {
  return <div data-testid="ga" />;
}

async function renderAnalytics() {
  vi.stubEnv("NODE_ENV", "production");
  vi.resetModules();
  vi.doMock("@next/third-parties/google", () => ({ GoogleAnalytics }));
  vi.doMock("@vercel/analytics/next", () => ({ Analytics: () => null }));
  vi.doMock("@vercel/speed-insights/next", () => ({
    SpeedInsights: () => null,
  }));
  const { Analytics } = await import("@/components/Analytics");
  return render(<Analytics text={en.consent} privacyHref="/privacy-policy" />);
}

describe("Analytics consent gate", () => {
  it("shows the banner and no GA before a choice", async () => {
    await renderAnalytics();
    expect(screen.getByText(en.consent.accept)).toBeInTheDocument();
    expect(screen.queryByTestId("ga")).toBeNull();
  });

  it("loads GA only after Accept", async () => {
    await renderAnalytics();
    fireEvent.click(screen.getByText(en.consent.accept));
    expect(await screen.findByTestId("ga")).toBeInTheDocument();
    expect(screen.queryByText(en.consent.accept)).toBeNull();
  });

  it("never loads GA after Decline", async () => {
    await renderAnalytics();
    fireEvent.click(screen.getByText(en.consent.decline));
    expect(screen.queryByTestId("ga")).toBeNull();
    expect(screen.queryByText(en.consent.accept)).toBeNull();
  });

  it("reopens from Cookie settings and Decline disables the loaded GA script", async () => {
    await renderAnalytics();
    const { GA_ID } = await import("@/lib/analytics");
    const { reopenConsentBanner } = await import("@/lib/consent");
    const flag = `ga-disable-${GA_ID}`;
    const flags = window as unknown as Record<string, boolean>;

    fireEvent.click(screen.getByText(en.consent.accept));
    expect(await screen.findByTestId("ga")).toBeInTheDocument();
    expect(flags[flag]).toBe(false);
    expect(screen.queryByText(en.consent.accept)).toBeNull();

    act(() => reopenConsentBanner());
    expect(screen.getByText(en.consent.decline)).toBeInTheDocument();

    fireEvent.click(screen.getByText(en.consent.decline));
    expect(flags[flag]).toBe(true);
    expect(window.localStorage.getItem("tb-analytics-consent")).toBe("denied");
    expect(screen.queryByTestId("ga")).toBeNull();
    expect(screen.queryByText(en.consent.decline)).toBeNull();
  });

  it("CookieSettingsButton reopens the banner, and renders nothing outside production", async () => {
    await renderAnalytics();
    const { CookieSettingsButton } = await import(
      "@/components/CookieSettingsButton"
    );
    fireEvent.click(screen.getByText(en.consent.decline));
    expect(screen.queryByText(en.consent.decline)).toBeNull();
    render(<CookieSettingsButton label="Cookie settings" />);
    fireEvent.click(screen.getByText("Cookie settings"));
    expect(screen.getByText(en.consent.decline)).toBeInTheDocument();
  });

  it("CookieSettingsButton is hidden when analytics is disabled", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.resetModules();
    const { CookieSettingsButton } = await import(
      "@/components/CookieSettingsButton"
    );
    render(<CookieSettingsButton label="Cookie settings" />);
    expect(screen.queryByText("Cookie settings")).toBeNull();
  });
});
