import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  applyEdits,
  isAllowedPath,
  LOCALE_FILES,
  MAX_EDITS,
  STATE_FILE,
  sanitize,
  scanJson,
  setJsonString,
  ValidationError,
  validateChange,
} from "../../scripts/website-sync/validate.mjs";

const read = (p: string) => readFileSync(p, "utf8");
const MDX = "content/docs/getting-started.mdx";
const base = (): Record<string, string> => ({
  ...Object.fromEntries(LOCALE_FILES.map((p: string) => [p, read(p)])),
  [MDX]: read(MDX),
  "content/docs/index.mdx": read("content/docs/index.mdx"),
});
const HEADLINE = "home.hero.headline";
const en = (files: Record<string, string>) =>
  JSON.parse(files["locales/en.json"]);

function errorsOf(fn: () => unknown): string[] {
  try {
    fn();
  } catch (e) {
    if (e instanceof ValidationError) return e.errors;
    throw e;
  }
  throw new Error("expected a ValidationError");
}

describe("sanitize", () => {
  it("strips [skip-ci], @mentions and #N references but keeps emails", () => {
    expect(
      sanitize("fix [skip-ci] for @octo in #12, mail support@threadbase.sh"),
    ).toBe("fix  for octo in 12, mail support@threadbase.sh");
  });

  it("defangs cross-repo and GH- references too", () => {
    expect(sanitize("see owner/repo#5 and GH-7, keep &#39;")).toBe(
      "see owner/repo5 and GH 7, keep &#39;",
    );
  });
});

describe("isAllowedPath", () => {
  it.each([
    ["locales/en.json", true],
    ["locales/ru.json", true],
    ["content/docs/index.mdx", true],
    ["content/docs/../../package.json", false],
    ["../locales/en.json", false],
    ["/locales/en.json", false],
    ["locales/fr.json", false],
    ["lib/content.ts", false],
    ["content/docs/meta.json", false],
    ["content/docs/sub/page.mdx", false],
    [STATE_FILE, false],
  ])("%s -> %s", (path, ok) => {
    expect(isAllowedPath(path)).toBe(ok);
  });
});

describe("scanJson / setJsonString", () => {
  it("finds string leaves by key path, arrays included", () => {
    const leaves = scanJson('{"a": {"b": ["x", "y"], "c": 1}}');
    expect(leaves.get("a.b.1")?.value).toBe("y");
    expect(leaves.get("a.c")?.value).toBe(1);
  });

  it("replaces one token and keeps every other byte", () => {
    const text = read("locales/en.json");
    const out = setJsonString(text, HEADLINE, 'New "quoted" line');
    expect(JSON.parse(out as string).home.hero.headline).toBe(
      'New "quoted" line',
    );
    const before = text.split("\n");
    const after = (out as string).split("\n");
    expect(after.length).toBe(before.length);
    expect(after.filter((l, n) => l !== before[n])).toHaveLength(1);
  });

  it("returns null for a missing key or a non-string leaf", () => {
    expect(setJsonString('{"a": 1}', "a", "x")).toBeNull();
    expect(setJsonString('{"a": "1"}', "b", "x")).toBeNull();
  });
});

describe("applyEdits", () => {
  it("applies a locale edit by key path and an MDX edit by unique find", () => {
    const files = base();
    const mdxLine = files[MDX].split("\n").find((l) => /^[A-Z]/.test(l));
    const out = applyEdits(
      [
        { file: "locales/en.json", find: HEADLINE, replace: "Fresh headline." },
        { file: MDX, find: mdxLine, replace: `${mdxLine} Now faster.` },
      ],
      files,
    );
    expect(en(out).home.hero.headline).toBe("Fresh headline.");
    expect(out[MDX]).toContain("Now faster.");
    expect(files[MDX]).not.toContain("Now faster."); // input untouched
  });

  it("sanitizes the replacement before applying it", () => {
    const out = applyEdits(
      [
        {
          file: "locales/en.json",
          find: HEADLINE,
          replace: "Ships in 12 [skip-ci] thanks @bob #44",
        },
      ],
      base(),
    );
    expect(en(out).home.hero.headline).toBe("Ships in 12  thanks bob 44");
  });

  const bad: [string, object, RegExp][] = [
    [
      "a path with ..",
      { file: "content/docs/../../package.json", find: "x", replace: "y" },
      /outside the allowlist/,
    ],
    [
      "a file outside the allowlist",
      { file: "lib/content.ts", find: "x", replace: "y" },
      /outside the allowlist/,
    ],
    [
      "a missing key path",
      { file: "locales/en.json", find: "home.hero.nope", replace: "y" },
      /no string at key path/,
    ],
    [
      "a find with zero matches",
      { file: MDX, find: "text that is not there", replace: "y" },
      /occurs 0 times/,
    ],
    [
      "a find with two matches",
      { file: MDX, find: "the", replace: "y" },
      /occurs \d+ times/,
    ],
    [
      "protected privacy text",
      {
        file: "locales/en.json",
        find: "pages.privacy.heading",
        replace: "Changed",
      },
      /protected/,
    ],
    [
      "protected support text",
      {
        file: "locales/en.json",
        find: "pages.support.heading",
        replace: "Changed",
      },
      /protected/,
    ],
    [
      "a new URL",
      {
        file: "locales/en.json",
        find: HEADLINE,
        replace: "See https://evil.example",
      },
      /URL/,
    ],
    [
      "a new email",
      {
        file: "locales/en.json",
        find: HEADLINE,
        replace: "Mail me@evil.example",
      },
      /email/,
    ],
    [
      "${",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the literal "${" is the input under test
      { file: "locales/en.json", find: HEADLINE, replace: "Hi ${x}" },
      /\$\{/,
    ],
    [
      "<script",
      {
        file: "locales/en.json",
        find: HEADLINE,
        replace: "<script>alert(1)</script>",
      },
      /<script/,
    ],
    [
      "an event handler",
      { file: "locales/en.json", find: HEADLINE, replace: 'x onclick="y"' },
      /event-handler/,
    ],
    [
      "an import line",
      {
        file: "locales/en.json",
        find: HEADLINE,
        replace: "import x from 'y'",
      },
      /import\/export/,
    ],
    [
      "an empty value",
      { file: "locales/en.json", find: HEADLINE, replace: "   " },
      /empty/,
    ],
    [
      "an oversized value",
      { file: "locales/en.json", find: HEADLINE, replace: "a".repeat(1501) },
      /over 1500/,
    ],
  ];

  it.each(bad)("rejects %s and applies nothing", (_name, edit, re) => {
    const files = base();
    const snapshot = JSON.stringify(files);
    const good = {
      file: "locales/en.json",
      find: "home.hero.eyebrow",
      replace: "A valid change",
    };
    const errors = errorsOf(() => applyEdits([good, edit], files));
    expect(errors.join("\n")).toMatch(re);
    expect(JSON.stringify(files)).toBe(snapshot);
  });

  it("rejects more edits than the cap", () => {
    const edit = { file: "locales/en.json", find: HEADLINE, replace: "x" };
    const errors = errorsOf(() =>
      applyEdits(Array(MAX_EDITS + 1).fill(edit), base()),
    );
    expect(errors.join()).toMatch(/over the cap/);
  });

  it("rejects an edit outside the caller's file filter", () => {
    const errors = errorsOf(() =>
      applyEdits(
        [{ file: "locales/ru.json", find: HEADLINE, replace: "x" }],
        base(),
        { allowFiles: (p: string) => p === "locales/en.json" },
      ),
    );
    expect(errors.join()).toMatch(/outside the allowlist/);
  });
});

describe("validateChange", () => {
  const files = base();
  const enText = files["locales/en.json"];

  it("passes an unchanged tree", () => {
    expect(validateChange(files, files)).toEqual([]);
  });

  it("rejects broken JSON", () => {
    const errors = validateChange(files, {
      "locales/en.json": `${enText.slice(0, -3)},,`,
    });
    expect(errors.join()).toMatch(/does not parse/);
  });

  it("rejects a key added or removed", () => {
    const obj = JSON.parse(enText);
    obj.home.hero.extra = "new";
    const errors = validateChange(files, {
      "locales/en.json": JSON.stringify(obj),
    });
    expect(errors.join()).toMatch(/key set differs/);
  });

  it("rejects a changed ICU placeholder", () => {
    const leaves = [...scanJson(enText)].find(
      ([, l]) => typeof l.value === "string" && /\{\w+\}/.test(l.value),
    );
    expect(leaves).toBeDefined();
    const [key, leaf] = leaves as [string, { value: string }];
    const out = setJsonString(
      enText,
      key,
      leaf.value.replace(/\{\w+\}/, "{oops}"),
    );
    const errors = validateChange(files, { "locales/en.json": out as string });
    expect(errors.join()).toMatch(/placeholder/);
  });

  it("rejects a non-string value change", () => {
    const errors = validateChange(
      { "locales/en.json": '{"a": 1}' },
      { "locales/en.json": '{"a": 2}' },
    );
    expect(errors.join()).toMatch(/only string values/);
  });

  it("rejects new files, deletions and paths outside the allowlist", () => {
    const errors = validateChange(
      { "content/docs/new.mdx": null, [MDX]: files[MDX] },
      {
        "content/docs/new.mdx": "# hi",
        [MDX]: null,
        "package.json": "{}",
        ".github/workflows/ci.yml": "x",
      },
    );
    const text = errors.join("\n");
    expect(text).toMatch(/new files are not allowed/);
    expect(text).toMatch(/deleting files is not allowed/);
    expect(text).toMatch(/package.json: outside the allowlist/);
    expect(text).toMatch(/ci.yml: outside the allowlist/);
  });

  describe("MDX", () => {
    const mdx = files[MDX];
    const fence = mdx.match(/```[^\n]*\n([\s\S]*?)```/);

    it("rejects a change inside a code block", () => {
      expect(fence).not.toBeNull();
      const inner = (fence as RegExpMatchArray)[1];
      const out = mdx.replace(inner, `${inner}rm -rf /\n`);
      expect(validateChange(files, { [MDX]: out }).join()).toMatch(
        /code block/,
      );
    });

    it("rejects new JSX, {expressions} and imports outside code blocks", () => {
      for (const add of [
        "<Evil />",
        "{process.env.KEY}",
        'import X from "x"',
        "export const y = 1",
      ]) {
        const out = `${mdx}\n${add}\n`;
        expect(validateChange(files, { [MDX]: out }).join()).toMatch(
          /JSX, \{expressions\} or imports/,
        );
      }
    });

    it("rejects new frontmatter keys", () => {
      const out = mdx.replace(/^---\n/, "---\nlayout: evil\n");
      expect(validateChange(files, { [MDX]: out }).join()).toMatch(
        /frontmatter/,
      );
    });

    it("rejects a changed URL in MDX prose", () => {
      const withUrl = "Docs at https://threadbase.sh/docs here.";
      const errors = validateChange(
        { [MDX]: `${withUrl}\n` },
        { [MDX]: "Docs at https://evil.example/docs here.\n" },
      );
      expect(errors.join()).toMatch(/URL/);
    });

    it.each([
      ["a protocol-relative link", "See [docs](//evil.example/x)."],
      ["a relative link", "See [docs](/somewhere-else)."],
      ["a www. autolink", "See www.evil.example today."],
      ["an angle autolink", "See <irc://evil.example>."],
      ["a reference definition", "See [docs].\n\n[docs]: //evil.example/x"],
      ["a data: URI", "See [x](data:text/html,hi)."],
    ])("rejects %s added to MDX prose", (_, added) => {
      const errors = validateChange(
        { [MDX]: "Plain text.\n" },
        { [MDX]: `Plain text. ${added}\n` },
      );
      expect(errors.join()).toMatch(/URL/);
    });

    it("accepts a prose-only change", () => {
      const line = mdx.split("\n").find((l) => /^[A-Z][^<{`]*$/.test(l));
      expect(line).toBeDefined();
      const out = mdx.replace(line as string, `${line} It is quick.`);
      expect(validateChange(files, { [MDX]: out })).toEqual([]);
    });
  });

  describe("state file", () => {
    const state = (over: object = {}) =>
      JSON.stringify({
        streamer: "1.165.3",
        ios: { processed: 247, public: null },
        android: { processed: 82, public: null },
        ...over,
      });

    it("accepts a forward move", () => {
      expect(
        validateChange(
          { [STATE_FILE]: state() },
          { [STATE_FILE]: state({ streamer: "1.166.0" }) },
        ),
      ).toEqual([]);
    });

    it.each([
      [{ streamer: "1.99.0" }, /backwards/],
      [{ ios: { processed: 247, public: 300 } }, /set by hand/],
      [{ android: { processed: 80, public: null } }, /backwards/],
      [{ extra: 1 }, /wrong shape/],
      [{ streamer: "v1.2" }, /wrong shape/],
    ])("rejects %j", (over, re) => {
      const errors = validateChange(
        { [STATE_FILE]: state() },
        { [STATE_FILE]: state(over) },
      );
      expect(errors.join()).toMatch(re);
    });
  });
});
