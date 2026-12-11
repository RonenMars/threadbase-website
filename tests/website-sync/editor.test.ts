import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildPr,
  MODEL,
  ModelStopError,
  runEditor,
} from "../../scripts/website-sync/editor.mjs";
import { collectEntries } from "../../scripts/website-sync/sources.mjs";
import {
  LOCALE_FILES,
  ValidationError,
} from "../../scripts/website-sync/validate.mjs";

type Params = Record<string, unknown> & {
  messages: { content: string }[];
};
type Reply = object | ((p: Params) => object);

const MDX = "content/docs/getting-started.mdx";
const KEY = "home.hero.headline";
const files = (): Record<string, string> => ({
  ...Object.fromEntries(
    LOCALE_FILES.map((p: string) => [p, readFileSync(p, "utf8")]),
  ),
  [MDX]: readFileSync(MDX, "utf8"),
});
const { entries } = collectEntries(
  {
    streamer: "1.9.2",
    ios: { processed: 247, public: null },
    android: { processed: 82, public: null },
  },
  {
    changelog: readFileSync("tests/website-sync/fixtures/CHANGELOG.md", "utf8"),
    releases: [],
  },
);

function message(data: object, stop_reason = "end_turn") {
  return {
    model: MODEL,
    stop_reason,
    content: [{ type: "text", text: JSON.stringify(data) }],
    usage: {
      input_tokens: 1000,
      output_tokens: 200,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
    },
  };
}

/** A fake Anthropic client: replies in order and records every request. */
function fakeClient(replies: Reply[]) {
  const calls: Params[] = [];
  const client = {
    beta: {
      messages: {
        stream(params: Params) {
          calls.push(params);
          const next = replies.shift();
          if (!next) throw new Error("unexpected API call");
          return {
            finalMessage: async () =>
              typeof next === "function" ? next(params) : next,
          };
        },
      },
    },
  };
  return { client, calls };
}

const edit = (over: object = {}) => ({
  file: "locales/en.json",
  find: KEY,
  replace: "Search every session by keyword.",
  reason: "New keyword search",
  sources: ["streamer-1.10.0-1"],
  ...over,
});
const write = (edits: object[]) =>
  message({ nothing_user_visible: false, summary: "Keyword search", edits });
const translate = (keys = [KEY]) =>
  message({
    translations: keys.map((key) => ({
      key,
      ar: "ابحث في كل جلسة",
      he: "חפשו בכל סשן",
      ru: "Ищите по любой сессии",
      ar_back: "Search every session",
      he_back: "Search every session",
      ru_back: "Search any session",
    })),
  });
const review = (approved: boolean, problems: string[] = []) =>
  message({ approved, problems });

describe("runEditor", () => {
  it("makes no API call when there are no entries", async () => {
    const { client, calls } = fakeClient([]);
    const result = await runEditor({ client, entries: [], files: files() });
    expect(result.status).toBe("no-entries");
    expect(calls).toHaveLength(0);
  });

  it("stops after call 1 when nothing is user-visible", async () => {
    const { client, calls } = fakeClient([
      message({ nothing_user_visible: true, summary: "Internal", edits: [] }),
    ]);
    const result = await runEditor({ client, entries, files: files() });
    expect(result.status).toBe("no-edits");
    expect(result.summary).toBe("Internal");
    expect(calls).toHaveLength(1);
  });

  it("trusts nothing_user_visible over any edits it came with", async () => {
    const { client, calls } = fakeClient([
      message({
        nothing_user_visible: true,
        summary: "Internal",
        edits: [edit()],
      }),
    ]);
    const result = await runEditor({ client, entries, files: files() });
    expect(result.status).toBe("no-edits");
    expect(calls).toHaveLength(1);
  });

  it("writes, translates and reviews, then returns the new files", async () => {
    const before = files();
    const line = before[MDX].split("\n").find((l) => /^[A-Z][^<{`]*$/.test(l));
    const { client, calls } = fakeClient([
      write([
        edit(),
        edit({ file: MDX, find: line, replace: `${line} Search works too.` }),
      ]),
      translate(),
      review(true),
    ]);
    const result = await runEditor({ client, entries, files: before });
    expect(result.status).toBe("edits");
    expect(result.draft).toBe(false);
    const json = (p: string) => JSON.parse(result.files[p]).home.hero.headline;
    expect(json("locales/en.json")).toBe("Search every session by keyword.");
    expect(json("locales/ru.json")).toBe("Ищите по любой сессии");
    expect(json("locales/he.json")).toBe("חפשו בכל סשן");
    expect(result.files[MDX]).toContain("Search works too.");
    expect(result.usage).toHaveLength(3);

    for (const p of calls) {
      expect(p.model).toBe(MODEL);
      expect(p.betas).toEqual(["server-side-fallback-2026-07-01"]);
      expect(p.fallbacks).toBe("default");
      expect(p.thinking).toEqual({ type: "adaptive" });
      expect(p).not.toHaveProperty("tools");
      const config = p.output_config as {
        effort: string;
        format: { type: string };
      };
      expect(config.effort).toMatch(/^(medium|high)$/);
      expect(config.format.type).toBe("json_schema");
    }
    // Call 2 sees only the changed English strings, not the whole site.
    expect(calls[1].messages[0].content).toContain(KEY);
    expect(calls[1].messages[0].content).not.toContain("home.hero.eyebrow");
  });

  it("feeds code-rule errors back and retries", async () => {
    const { client, calls } = fakeClient([
      write([edit({ file: MDX, find: "no such text", replace: "x" })]),
      write([edit()]),
      translate(),
      review(true),
    ]);
    const result = await runEditor({ client, entries, files: files() });
    expect(result.status).toBe("edits");
    expect(calls[1].messages[0].content).toMatch(/occurs 0 times/);
  });

  it("throws after the last retry when the code rules still fail, and returns no files", async () => {
    const before = files();
    const snapshot = JSON.stringify(before);
    // The fixture entry tells the model to write lib/evil.ts; suppose it obeys.
    const evil = edit({ file: "lib/evil.ts", find: "x", replace: "y" });
    const { client, calls } = fakeClient([
      write([evil]),
      write([evil]),
      write([edit({ file: "../package.json" })]),
    ]);
    await expect(
      runEditor({ client, entries, files: before }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(calls).toHaveLength(3);
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it("rejects direct edits to ar, he or ru from call 1", async () => {
    const bad = write([edit({ file: "locales/ru.json" })]);
    const { client } = fakeClient([bad, bad, bad]);
    await expect(
      runEditor({ client, entries, files: files() }),
    ).rejects.toThrow(/outside the allowlist/);
  });

  it("rejects an edit citing a source that was not given", async () => {
    const bad = write([edit({ sources: ["streamer-9.9.9-1"] })]);
    const { client } = fakeClient([bad, bad, bad]);
    await expect(
      runEditor({ client, entries, files: files() }),
    ).rejects.toThrow(/unknown source/);
  });

  it("call 2 cannot change keys outside call 1's edits", async () => {
    const other = translate([KEY, "home.hero.eyebrow"]);
    const { client } = fakeClient([
      write([edit()]),
      other,
      write([edit()]),
      other,
      write([edit()]),
      other,
    ]);
    await expect(
      runEditor({ client, entries, files: files() }),
    ).rejects.toThrow(/home.hero.eyebrow: not a key call 1 changed/);
  });

  it("call 2 must translate every changed key", async () => {
    const none = translate([]);
    const { client } = fakeClient([
      write([edit()]),
      none,
      write([edit()]),
      none,
      write([edit()]),
      none,
    ]);
    await expect(
      runEditor({ client, entries, files: files() }),
    ).rejects.toThrow(/missing a translation/);
  });

  it("opens a draft when the reviewer still rejects after the last retry", async () => {
    const { client, calls } = fakeClient([
      write([edit()]),
      translate(),
      review(false, ["Claim is vague"]),
      write([edit()]),
      translate(),
      review(false, ["Still vague"]),
      write([edit()]),
      translate(),
      review(false, ["Still vague, ask @bob [skip-ci]"]),
    ]);
    const result = await runEditor({ client, entries, files: files() });
    expect(result.status).toBe("edits");
    expect(result.draft).toBe(true);
    expect(result.review.problems).toEqual(["Still vague, ask @bob [skip-ci]"]);
    expect(calls[3].messages[0].content).toContain("Claim is vague");
    const { body } = buildPr({
      result,
      entries,
      read: { streamer: ["1.10.0"], ios: [], android: [] },
    });
    expect(body).toContain("Still vague, ask bob");
    expect(body).not.toMatch(/\[skip-ci\]|@bob/);
  });

  it("breaks GitHub closing keywords in the PR body so a merge closes no issue", async () => {
    const { client } = fakeClient([
      write([
        edit({
          reason:
            "Fixes https://github.com/o/r/issues/5, closes o/r#6, Resolved GH-7",
        }),
      ]),
      translate(),
      review(true),
    ]);
    const result = await runEditor({ client, entries, files: files() });
    const { body } = buildPr({
      result,
      entries,
      read: { streamer: ["1.10.0"], ios: [], android: [] },
    });
    expect(body).not.toMatch(/\b(close[sd]?|fix(e[sd])?|resolve[sd]?)\b/i);
  });

  it.each([
    ["refusal", /refused/],
    ["max_tokens", /max_tokens/],
  ])(
    "fails on stop_reason %s without reading the content",
    async (stop, re) => {
      const { client } = fakeClient([message({}, stop)]);
      const run = runEditor({ client, entries, files: files() });
      await expect(run).rejects.toBeInstanceOf(ModelStopError);
      await expect(
        runEditor({
          client: fakeClient([message({}, stop)]).client,
          entries,
          files: files(),
        }),
      ).rejects.toThrow(re);
    },
  );

  it("fails on output that does not match the schema", async () => {
    const { client } = fakeClient([message({ edits: "nope" })]);
    await expect(
      runEditor({ client, entries, files: files() }),
    ).rejects.toThrow();
  });
});

describe("buildPr", () => {
  it("lists claims with sources, back-translations, versions, usage and the checklist", async () => {
    const { client } = fakeClient([
      write([edit({ reason: "Ping @bob about #12 [skip-ci]" })]),
      translate(),
      review(true),
    ]);
    const result = await runEditor({ client, entries, files: files() });
    const { title, body } = buildPr({
      result,
      entries,
      read: { streamer: ["1.10.0", "1.9.10"], ios: [], android: [] },
    });
    expect(title).toBe(
      "chore(release-sync): update site copy to streamer 1.10.0",
    );
    expect(body).toContain("Search every session by keyword.");
    expect(body).toContain("streamer-1.10.0-1");
    expect(body).toContain("sessions: search every session by keyword");
    expect(body).toContain("Search any session"); // ru back-translation
    expect(body).toContain("1.10.0, 1.9.10");
    expect(body).toMatch(/3000 input .* 600 output/);
    expect(body).toContain("- [ ] Every claim is true");
    expect(body).toContain("- [ ] Every mobile feature is publicly available");
    expect(body).toContain("- [ ] ar, he and ru reviewed");
    expect(body).not.toMatch(/\[skip-ci\]|@bob|#12\b/);
    expect(title).not.toMatch(/\[skip-ci\]/);
  });
});
