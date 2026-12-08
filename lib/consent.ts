export type Consent = "granted" | "denied";

export const CONSENT_KEY = "tb-analytics-consent";
const CHANGE_EVENT = "tb-consent-change";

/** The stored choice, or null if the visitor has not chosen (or storage is unavailable). */
export function getConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function setConsent(value: Consent): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Storage blocked: the choice lasts until reload, and GA stays off.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Withdraw consent: forget the choice and delete the Google Analytics cookies.
 * GA keeps running in the current page once loaded, so callers reload afterwards.
 */
export function resetConsent(): void {
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Nothing stored if storage is blocked.
  }
  const parts = window.location.hostname.split(".");
  // GA sets its cookies on the registrable domain, so try every suffix.
  const domains = parts.map((_, i) => parts.slice(i).join("."));
  for (const entry of document.cookie.split("; ")) {
    const name = entry.split("=")[0];
    if (!name.startsWith("_ga")) continue;
    for (const domain of [undefined, ...domains]) {
      const scope = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; path=/${scope}; max-age=0`;
    }
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeConsent(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
