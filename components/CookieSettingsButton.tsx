"use client";

import { analyticsEnabled } from "@/lib/analytics";
import { reopenConsentBanner } from "@/lib/consent";

/** Reopens the consent banner. Renders only where analytics is enabled. */
export function CookieSettingsButton({
  label,
  className,
}: {
  label: string;
  className?: string;
}): React.JSX.Element | null {
  if (!analyticsEnabled) return null;
  return (
    <button className={className} onClick={reopenConsentBanner} type="button">
      {label}
    </button>
  );
}
