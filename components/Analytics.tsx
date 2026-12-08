"use client";

import { useSyncExternalStore } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ConsentBanner, type ConsentText } from "@/components/ConsentBanner";
import { analyticsEnabled, GA_ID } from "@/lib/analytics";
import { getConsent, subscribeConsent } from "@/lib/consent";

/**
 * Render once inside every root `<body>` (locale layout and docs layout).
 * The repo has several root layouts, so there is no single place above them.
 * GA4 loads only in production and only after the visitor accepts the banner.
 * Vercel Analytics and Speed Insights are cookieless, so they are not gated.
 */
export function Analytics({
  text,
  privacyHref,
}: {
  text: ConsentText;
  privacyHref: string;
}): React.JSX.Element {
  // The server snapshot is "denied" so nothing flashes before hydration.
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsent,
    () => "denied" as const,
  );

  return (
    <>
      {analyticsEnabled && consent === "granted" ? (
        <GoogleAnalytics gaId={GA_ID} />
      ) : null}
      {analyticsEnabled && consent === null ? (
        <ConsentBanner text={text} privacyHref={privacyHref} />
      ) : null}
      <VercelAnalytics />
      <SpeedInsights />
    </>
  );
}
