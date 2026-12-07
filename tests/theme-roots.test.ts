import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Every root layout supplies its own <html>. One that hardcodes the `dark`
// class, or skips the theme script, stays dark whatever the visitor chose.
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const roots = files("app")
  .filter((path) => /\.tsx$/.test(path))
  .map((path) => ({
    path,
    // Comments mention <html> too (app/layout.tsx says it must not render one).
    source: readFileSync(path, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, ""),
  }))
  .filter(({ source }) => /<html[\s>]/.test(source));

describe("root layouts follow the selected theme", () => {
  it("finds the root layouts", () => {
    expect(roots.length).toBeGreaterThanOrEqual(5);
  });

  it.each(roots.map((r) => [r.path, r.source]))(
    "%s does not hardcode a theme class",
    (_path, source) => {
      expect(source).not.toMatch(/className=\{?[`"]dark[ `"]/);
    },
  );

  it.each(
    roots
      .filter((r) => !r.path.endsWith("global-error.tsx"))
      .map((r) => [r.path, r.source]),
  )("%s sets the theme before first paint", (_path, source) => {
    expect(source).toContain("<ThemeScript />");
    expect(source).toContain("suppressHydrationWarning");
  });
});
