/**
 * Light / Dark / System theme.
 *
 * The page carries the resolved theme as a `light` or `dark` class on <html>,
 * set before first paint by THEME_INIT_SCRIPT. Semantic tokens in
 * `app/globals.css` key off that class; `:root` alone is the dark palette, so a
 * document the script never ran on (no JS) stays dark, as the site always was.
 *
 * Only the explicit choice is stored. "system" is the absence of a stored value.
 */

export const THEME_STORAGE_KEY = "threadbase-theme";

export const THEME_CHOICES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type ResolvedTheme = "light" | "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Anything but an explicit "light" or "dark" (missing, stale, tampered) is "system". */
export function parseTheme(value: unknown): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system";
}

export function resolveTheme(
  choice: ThemeChoice,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (choice === "system") return systemPrefersDark ? "dark" : "light";
  return choice;
}

/** Storage can throw (blocked cookies, private mode, sandboxed frames). */
export function readTheme(): ThemeChoice {
  try {
    return parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/** Applies the choice to the document now and remembers it when storage allows. */
export function saveTheme(choice: ThemeChoice): void {
  try {
    if (choice === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Unavailable storage: the choice still applies for this page view.
  }

  const resolved = resolveTheme(choice, matchMedia(DARK_QUERY).matches);
  const root = document.documentElement;
  root.classList.toggle("light", resolved === "light");
  root.classList.toggle("dark", resolved === "dark");
}

/**
 * Blocking inline script for <head>: resolves the theme before first paint and
 * keeps it current (OS appearance changes in "system" mode, and choices made in
 * another tab). Its rules must match parseTheme/resolveTheme above;
 * tests/theme.test.ts runs both against the same cases.
 */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement,q=matchMedia("${DARK_QUERY}");function a(){var c;try{c=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}var l=c==="light"||(c!=="dark"&&!q.matches);d.classList.toggle("light",l);d.classList.toggle("dark",!l)}a();q.addEventListener("change",a);addEventListener("storage",a)})()`;
