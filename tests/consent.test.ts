import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_KEY,
  getConsent,
  resetConsent,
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

  it("withdraws consent: clears the choice and the _ga cookies, then notifies", () => {
    setConsent("granted");
    document.cookie = "_ga=GA1.1.1; path=/";
    document.cookie = "_ga_ABC123=GS1.1.1; path=/";
    document.cookie = "keep=1; path=/";
    const onChange = vi.fn();
    const unsubscribe = subscribeConsent(onChange);
    resetConsent();
    unsubscribe();
    expect(getConsent()).toBeNull();
    expect(document.cookie).not.toContain("_ga");
    expect(document.cookie).toContain("keep=1");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
