"use client";

import { Moon, Sun } from "lucide-react";
import { saveTheme } from "@/lib/theme";

export type ThemeToggleLabels = {
  ariaLabel: string;
};

/**
 * One-click Light / Dark switch. The icon follows the page's resolved theme
 * through CSS (the `light` class on <html>), so it is right on first paint;
 * a click flips to the other theme and remembers it.
 */
export function ThemeToggle({
  labels,
}: {
  labels: ThemeToggleLabels;
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={labels.ariaLabel}
      onClick={() =>
        saveTheme(
          document.documentElement.classList.contains("light")
            ? "dark"
            : "light",
        )
      }
      className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-bg-secondary/85 text-secondary shadow-lg backdrop-blur transition-[border-color,color,box-shadow,transform] duration-300 ease-out hover:border-accent hover:text-primary hover:shadow-accent-glow motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
    >
      <Moon aria-hidden="true" size={18} className="in-[.light]:hidden" />
      <Sun aria-hidden="true" size={18} className="hidden in-[.light]:block" />
    </button>
  );
}
