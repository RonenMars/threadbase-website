export type Consent = "granted" | "denied";

export const CONSENT_KEY = "tb-analytics-consent";
const CHANGE_EVENT = "tb-consent-change";
const REOPEN_EVENT = "tb-consent-reopen";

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

/** Ask the banner to open again, so the visitor can change a stored choice. */
export function reopenConsentBanner(): void {
  window.dispatchEvent(new Event(REOPEN_EVENT));
}

export function onReopenConsentBanner(onReopen: () => void): () => void {
  window.addEventListener(REOPEN_EVENT, onReopen);
  return () => window.removeEventListener(REOPEN_EVENT, onReopen);
}

export function subscribeConsent(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
