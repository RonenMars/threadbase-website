import { THEME_INIT_SCRIPT } from "@/lib/theme";

/**
 * Render inside <head> of every root layout so the theme is on <html> before
 * first paint. The root's <html> needs `suppressHydrationWarning`: this script
 * adds a class the server markup does not have.
 */
export function ThemeScript(): React.JSX.Element {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a module constant, no user input
  return <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />;
}
