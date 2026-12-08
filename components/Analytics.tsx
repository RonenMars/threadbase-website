import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { analyticsEnabled, GA_ID } from "@/lib/analytics";

/**
 * Render once inside every root `<body>` (locale layout and docs layout).
 * The repo has several root layouts, so there is no single place above them.
 * GA4 only loads in production; Vercel's components are inert off-platform.
 */
export function Analytics(): React.JSX.Element {
  return (
    <>
      {analyticsEnabled ? <GoogleAnalytics gaId={GA_ID} /> : null}
      <VercelAnalytics />
      <SpeedInsights />
    </>
  );
}
