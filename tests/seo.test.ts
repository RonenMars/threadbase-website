import { describe, expect, it } from "vitest";
import { localeAlternates } from "@/lib/seo";

describe("localeAlternates", () => {
  it("leaves the default locale unprefixed and prefixes the others", () => {
    const en = localeAlternates("en", "/betas");
    expect(en.canonical).toBe("https://threadbase.sh/betas");
    expect(en.languages).toMatchObject({
      en: "https://threadbase.sh/betas",
      he: "https://threadbase.sh/he/betas",
      "x-default": "https://threadbase.sh/betas",
    });
  });

  it("uses the bare origin for the home page", () => {
    expect(localeAlternates("en", "").canonical).toBe("https://threadbase.sh");
    expect(localeAlternates("ru", "").canonical).toBe(
      "https://threadbase.sh/ru",
    );
  });
});
