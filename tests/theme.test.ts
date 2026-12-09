// biome-ignore-all lint/suspicious/noDocumentCookie: the tests read and write the theme cookie directly
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  parseTheme,
  resolveTheme,
  saveTheme,
  THEME_CHOICES,
  THEME_COOKIE,
  THEME_INIT_SCRIPT,
} from "@/lib/theme";

type Stub = { matches: boolean; listeners: Array<() => void> };

function stubMatchMedia(prefersDark: boolean): Stub {
  const stub: Stub = { matches: prefersDark, listeners: [] };
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return stub.matches;
    },
    addEventListener: (_type: string, listener: () => void) => {
      stub.listeners.push(listener);
    },
  }));
  return stub;
}

function setCookie(value: string | null): void {
  document.cookie =
    value === null
      ? `${THEME_COOKIE}=; path=/; max-age=0`
      : `${THEME_COOKIE}=${value}; path=/`;
}

function htmlClasses(): string[] {
  return [...document.documentElement.classList].sort();
}

function runInitScript(): void {
  // A Function body runs in global scope, as a <script> tag would.
  new Function(THEME_INIT_SCRIPT)();
}

beforeEach(() => {
  document.documentElement.className = "";
  setCookie(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseTheme", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["system", null],
    [null, null],
    [undefined, null],
    ["", null],
    ["LIGHT", null],
    ["sepia", null],
  ])("parses %j as %s", (value, expected) => {
    expect(parseTheme(value)).toBe(expected);
  });
});

describe("resolveTheme", () => {
  it.each([
    ["light", true, "light"],
    ["light", false, "light"],
    ["dark", true, "dark"],
    ["dark", false, "dark"],
    [null, true, "dark"],
    [null, false, "light"],
  ] as const)(
    "%s with OS dark=%s resolves to %s",
    (choice, osDark, expected) => {
      expect(resolveTheme(choice, osDark)).toBe(expected);
    },
  );
});

describe("THEME_INIT_SCRIPT agrees with parseTheme + resolveTheme", () => {
  const stored: Array<string | null> = [
    "light",
    "dark",
    null,
    "system",
    "bogus",
  ];

  for (const value of stored) {
    for (const prefersDark of [true, false]) {
      it(`cookie=${value} osDark=${prefersDark}`, () => {
        setCookie(value);
        stubMatchMedia(prefersDark);
        runInitScript();

        const expected = resolveTheme(parseTheme(value), prefersDark);
        const other = expected === "light" ? "dark" : "light";
        expect(htmlClasses()).toEqual([expected]);
        expect(document.documentElement.classList.contains(other)).toBe(false);
      });
    }
  }

  it("is not fooled by another cookie whose name ends the same", () => {
    document.cookie = `x-${THEME_COOKIE}=light; path=/`;
    stubMatchMedia(true);
    runInitScript();
    expect(htmlClasses()).toEqual(["dark"]);
    document.cookie = `x-${THEME_COOKIE}=; path=/; max-age=0`;
  });

  it("follows OS appearance changes while no choice is stored", () => {
    const mql = stubMatchMedia(true);
    runInitScript();
    expect(htmlClasses()).toEqual(["dark"]);

    mql.matches = false;
    for (const listener of mql.listeners) listener();
    expect(htmlClasses()).toEqual(["light"]);
  });

  it("ignores OS appearance changes once a choice is stored", () => {
    setCookie("dark");
    const mql = stubMatchMedia(true);
    runInitScript();

    mql.matches = false;
    for (const listener of mql.listeners) listener();
    expect(htmlClasses()).toEqual(["dark"]);
  });

  it("keeps other classes on <html>", () => {
    document.documentElement.className = "font-sans";
    setCookie("light");
    stubMatchMedia(true);
    runInitScript();
    expect(htmlClasses()).toEqual(["font-sans", "light"]);
  });
});

describe("saveTheme", () => {
  it.each(["light", "dark"] as const)(
    "stores %s in a cookie and applies it",
    (choice) => {
      saveTheme(choice);
      expect(document.cookie).toContain(`${THEME_COOKIE}=${choice}`);
      expect(htmlClasses()).toEqual([choice]);
    },
  );

  it("sets a one-year, site-wide, same-site cookie", () => {
    const writes: string[] = [];
    const desc = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");
    Object.defineProperty(document, "cookie", {
      configurable: true,
      get: () => "",
      set: (v: string) => void writes.push(v),
    });
    try {
      saveTheme("dark");
    } finally {
      delete (document as { cookie?: string }).cookie;
      if (desc) Object.defineProperty(Document.prototype, "cookie", desc);
    }
    expect(writes).toEqual([
      `${THEME_COOKIE}=dark; path=/; max-age=31536000; samesite=lax`,
    ]);
  });

  it("still applies the choice when cookies are unavailable", () => {
    Object.defineProperty(document, "cookie", {
      configurable: true,
      get: () => "",
      set: () => {
        throw new Error("blocked");
      },
    });
    try {
      expect(() => saveTheme("light")).not.toThrow();
      expect(htmlClasses()).toEqual(["light"]);
    } finally {
      delete (document as { cookie?: string }).cookie;
    }
  });

  it("offers exactly light and dark", () => {
    expect([...THEME_CHOICES]).toEqual(["light", "dark"]);
  });
});
