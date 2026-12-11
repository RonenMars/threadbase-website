"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { saveTheme } from "@/lib/theme";

export type ThemeToggleLabels = {
  /** Names the dark theme; the button is pressed while it is on. */
  ariaLabel: string;
};

/**
 * One-click Light / Dark switch. The icon follows the page's resolved theme
 * through CSS (the `light` class on <html>), so it is right on first paint;
 * a click flips to the other theme and remembers it. Screen readers get a
 * "Dark theme" toggle whose pressed state tracks that same class, so it also
 * follows an OS change while nothing is stored.
 */
export function ThemeToggle({
  labels,
}: {
  labels: ThemeToggleLabels;
}): React.JSX.Element {
  const [dark, setDark] = useState<boolean>();

  useEffect(() => {
    const root = document.documentElement;
    const sync = (): void => setDark(!root.classList.contains("light"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <button
      type="button"
      aria-label={labels.ariaLabel}
      aria-pressed={dark}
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
