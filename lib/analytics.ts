import { getConsent } from "@/lib/consent";

/** GA4 measurement ID fallback; override with NEXT_PUBLIC_GA_ID. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "G-15SJYCF7JM";

export const analyticsEnabled = process.env.NODE_ENV === "production";

/** Every event the site sends, with its parameters. Keep in step with docs/analytics.md. */
export type AnalyticsEvents = {
  cta_click: { cta: string; location: string };
  install_command_copy: { command: string };
  docs_search: { query_length: number };
  language_switch: { from: string; to: string };
  download_click: { platform: string; location: string };
  waitlist_signup: { location: string };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

type Gtag = (command: "event", name: string, params: object) => void;

/** Sends a GA4 event in production once the visitor has accepted; a no-op otherwise. */
export function track<N extends AnalyticsEventName>(
  name: N,
  params: AnalyticsEvents[N],
): void {
  if (!analyticsEnabled || typeof window === "undefined") return;
  if (getConsent() !== "granted") return;
  (window as { gtag?: Gtag }).gtag?.("event", name, params);
}
