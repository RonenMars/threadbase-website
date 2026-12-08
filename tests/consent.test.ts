import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_KEY,
  getConsent,
  onReopenConsentBanner,
  reopenConsentBanner,
  setConsent,
  subscribeConsent,
} from "@/lib/consent";

afterEach(() => window.localStorage.clear());

describe("consent", () => {
  it("is null until a choice is stored, and ignores junk values", () => {
    expect(getConsent()).toBeNull();
    window.localStorage.setItem(CONSENT_KEY, "maybe");
    expect(getConsent()).toBeNull();
  });

  it("stores the choice and notifies subscribers", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeConsent(onChange);
    setConsent("granted");
    expect(getConsent()).toBe("granted");
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
    setConsent("denied");
    expect(getConsent()).toBe("denied");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("notifies a listener when the banner is asked to reopen", () => {
    const onReopen = vi.fn();
    const stop = onReopenConsentBanner(onReopen);
    reopenConsentBanner();
    stop();
    reopenConsentBanner();
    expect(onReopen).toHaveBeenCalledTimes(1);
  });
});
