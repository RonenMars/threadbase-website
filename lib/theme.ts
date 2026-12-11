/**
 * Light / Dark theme.
 *
 * The page carries the resolved theme as a `light` or `dark` class on <html>,
 * set before first paint by THEME_INIT_SCRIPT. Semantic tokens in
 * `app/globals.css` key off that class; `:root` alone is the dark palette, so a
 * document the script never ran on (no JS) stays dark, as the site always was.
 *
 * With no stored choice the page follows the OS appearance. Only a choice the
 * visitor makes in the toggle is stored, in a first-party cookie.
 */

export const THEME_COOKIE = "threadbase-theme";

export const THEME_CHOICES = ["light", "dark"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

const DARK_QUERY = "(prefers-color-scheme: dark)";
const ONE_YEAR = 60 * 60 * 24 * 365;

/** Anything but an explicit "light" or "dark" (missing, stale, tampered) is no choice. */
export function parseTheme(value: unknown): ThemeChoice | null {
  return value === "light" || value === "dark" ? value : null;
}

/** `null` means the visitor never chose: follow the OS. */
export function resolveTheme(
  choice: ThemeChoice | null,
  systemPrefersDark: boolean,
): ThemeChoice {
  return choice ?? (systemPrefersDark ? "dark" : "light");
}

/** Applies the choice to the document now and remembers it for a year. */
export function saveTheme(choice: ThemeChoice): void {
  try {
    const secure = location.protocol === "https:" ? "; secure" : "";
    // biome-ignore lint/suspicious/noDocumentCookie: the async Cookie Store API is not available everywhere yet
    document.cookie = `${THEME_COOKIE}=${choice}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
  } catch {
    // Cookies unavailable: the choice still applies for this page view.
  }

  const root = document.documentElement;
  root.classList.toggle("light", choice === "light");
  root.classList.toggle("dark", choice === "dark");
}

/**
 * Blocking inline script for <head>: resolves the theme before first paint and
 * keeps it current when the OS appearance changes and no choice is stored. Its
 * rules must match parseTheme/resolveTheme above; tests/theme.test.ts runs both
 * against the same cases.
 */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement,q=matchMedia("${DARK_QUERY}");function a(){var c;try{c=(document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/)||[])[1]}catch(e){}var l=c==="light"||(c!=="dark"&&!q.matches);d.classList.toggle("light",l);d.classList.toggle("dark",!l)}a();q.addEventListener("change",a)})()`;
