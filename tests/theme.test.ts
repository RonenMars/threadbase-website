import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  parseTheme,
  readTheme,
  resolveTheme,
  saveTheme,
  THEME_CHOICES,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  type ThemeChoice,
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

function stubStorage(value: string | null | "throws"): void {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      if (value === "throws") throw new Error("blocked");
      return value;
    },
    setItem: () => {
      if (value === "throws") throw new Error("blocked");
    },
    removeItem: () => {
      if (value === "throws") throw new Error("blocked");
    },
  });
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
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseTheme", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["system", "system"],
    [null, "system"],
    [undefined, "system"],
    ["", "system"],
    ["LIGHT", "system"],
    ["sepia", "system"],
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
    ["system", true, "dark"],
    ["system", false, "light"],
  ] as const)(
    "%s with OS dark=%s resolves to %s",
    (choice, osDark, expected) => {
      expect(resolveTheme(choice, osDark)).toBe(expected);
    },
  );
});

describe("readTheme", () => {
  it("returns the stored explicit choice", () => {
    stubStorage("light");
    expect(readTheme()).toBe("light");
  });

  it("falls back to system when storage throws", () => {
    stubStorage("throws");
    expect(readTheme()).toBe("system");
  });
});

describe("THEME_INIT_SCRIPT agrees with parseTheme + resolveTheme", () => {
  const stored: Array<string | null> = [
    "light",
    "dark",
    "system",
    null,
    "bogus",
  ];

  for (const value of stored) {
    for (const prefersDark of [true, false]) {
      it(`stored=${value} osDark=${prefersDark}`, () => {
        stubStorage(value);
        stubMatchMedia(prefersDark);
        runInitScript();

        const expected = resolveTheme(parseTheme(value), prefersDark);
        const other = expected === "light" ? "dark" : "light";
        expect(htmlClasses()).toEqual([expected]);
        expect(document.documentElement.classList.contains(other)).toBe(false);
      });
    }
  }

  it("resolves from the OS preference when storage throws", () => {
    stubStorage("throws");
    stubMatchMedia(false);
    runInitScript();
    expect(htmlClasses()).toEqual(["light"]);
  });

  it("follows OS appearance changes while the choice is system", () => {
    stubStorage(null);
    const mql = stubMatchMedia(true);
    runInitScript();
    expect(htmlClasses()).toEqual(["dark"]);

    mql.matches = false;
    for (const listener of mql.listeners) listener();
    expect(htmlClasses()).toEqual(["light"]);
  });

  it("ignores OS appearance changes while a choice is stored", () => {
    stubStorage("dark");
    const mql = stubMatchMedia(true);
    runInitScript();

    mql.matches = false;
    for (const listener of mql.listeners) listener();
    expect(htmlClasses()).toEqual(["dark"]);
  });

  it("keeps other classes on <html>", () => {
    document.documentElement.className = "font-sans";
    stubStorage("light");
    stubMatchMedia(true);
    runInitScript();
    expect(htmlClasses()).toEqual(["font-sans", "light"]);
  });
});

describe("saveTheme", () => {
  function recordingStorage(): Map<string, string> {
    const data = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    });
    return data;
  }

  it.each([
    ["light", true, "light"],
    ["dark", false, "dark"],
  ] as const)("persists %s and applies it", (choice, osDark, applied) => {
    const data = recordingStorage();
    stubMatchMedia(osDark);
    saveTheme(choice);
    expect(data.get(THEME_STORAGE_KEY)).toBe(choice);
    expect(htmlClasses()).toEqual([applied]);
  });

  it("clears storage for system and applies the OS preference", () => {
    const data = recordingStorage();
    data.set(THEME_STORAGE_KEY, "light");
    stubMatchMedia(true);
    saveTheme("system");
    expect(data.has(THEME_STORAGE_KEY)).toBe(false);
    expect(htmlClasses()).toEqual(["dark"]);
  });

  it("still applies the choice when storage throws", () => {
    stubStorage("throws");
    stubMatchMedia(true);
    expect(() => saveTheme("light")).not.toThrow();
    expect(htmlClasses()).toEqual(["light"]);
  });

  it("offers exactly light, dark and system", () => {
    const choices: readonly ThemeChoice[] = THEME_CHOICES;
    expect([...choices]).toEqual(["light", "dark", "system"]);
  });
});
