import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  delete (window as { gtag?: unknown }).gtag;
});

async function load(nodeEnv: string) {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.resetModules();
  return import("@/lib/analytics");
}

describe("track", () => {
  it("is a no-op outside production", async () => {
    const gtag = vi.fn();
    (window as { gtag?: unknown }).gtag = gtag;
    const { track } = await load("development");
    track("cta_click", { cta: "primary", location: "hero" });
    expect(gtag).not.toHaveBeenCalled();
  });

  it("sends the event to gtag in production", async () => {
    const gtag = vi.fn();
    (window as { gtag?: unknown }).gtag = gtag;
    const { track } = await load("production");
    track("language_switch", { from: "en", to: "he" });
    expect(gtag).toHaveBeenCalledWith("event", "language_switch", {
      from: "en",
      to: "he",
    });
  });

  it("does not throw before gtag has loaded", async () => {
    const { track } = await load("production");
    expect(() =>
      track("waitlist_signup", { location: "final_cta" }),
    ).not.toThrow();
  });
});
