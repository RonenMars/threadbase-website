import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  collectEntries,
  fetchAllReleases,
  parseChangelog,
  parseReleaseNotes,
} from "../../scripts/website-sync/sources.mjs";

const CHANGELOG = readFileSync(
  "tests/website-sync/fixtures/CHANGELOG.md",
  "utf8",
);
const state = (over: object = {}) => ({
  streamer: "1.9.2",
  ios: { processed: 247, public: null },
  android: { processed: 82, public: null },
  ...over,
});
const release = (tag: string, body: string, extra: object = {}) => ({
  tag_name: tag,
  body,
  draft: false,
  prerelease: false,
  ...extra,
});

describe("parseChangelog", () => {
  it("reads every release, empty headings and # minor headings included", () => {
    const releases = parseChangelog(CHANGELOG);
    expect(releases.map((r: { version: string }) => r.version)).toEqual([
      "1.10.0",
      "1.9.2",
      "1.9.10",
      "1.9.0",
    ]);
    expect(releases[1].entries).toEqual([]);
  });

  it("strips links, commit hashes and closes lists from entries", () => {
    const [first] = parseChangelog(CHANGELOG);
    expect(first.entries[0]).toEqual({
      type: "feat",
      text: "sessions: search every session by keyword",
    });
  });
});

describe("parseReleaseNotes", () => {
  it("reads conventional bullet lines", () => {
    expect(
      parseReleaseNotes(
        "iOS build 250\n\n- feat(chat): voice input (#1700)\n- chore(deps): bump vite (#1701)\n- Plain note\n",
      ),
    ).toEqual([
      { type: "feat", text: "chat: voice input" },
      { type: "chore", text: "deps: bump vite" },
      { type: "note", text: "Plain note" },
    ]);
  });
});

describe("collectEntries", () => {
  it("keeps only newer, user-visible streamer entries, compared numerically", () => {
    const { entries, read, nextState } = collectEntries(state(), {
      changelog: CHANGELOG,
      releases: [],
    });
    expect(entries.map((e: { id: string }) => e.id)).toEqual([
      "streamer-1.10.0-1",
      "streamer-1.10.0-2",
      "streamer-1.9.10-1",
    ]);
    expect(entries[2].text).toBe(
      "agent: keep the session alive after a network drop",
    );
    expect(read.streamer).toEqual(["1.10.0", "1.9.10"]);
    expect(nextState.streamer).toBe("1.10.0");
  });

  it("sanitizes quoted entries", () => {
    const { entries } = collectEntries(state(), {
      changelog: CHANGELOG,
      releases: [],
    });
    expect(entries[1].text).not.toMatch(/@attacker|\[skip-ci\]/);
    expect(entries[1].text).toContain("attacker");
  });

  it("returns nothing when only chores and bumps are new", () => {
    const { entries, nextState } = collectEntries(
      state({ streamer: "1.10.0" }),
      { changelog: CHANGELOG, releases: [] },
    );
    expect(entries).toEqual([]);
    expect(nextState.streamer).toBe("1.10.0");
  });

  it("skips mobile notes until a public build is recorded (D3)", () => {
    const releases = [release("ios-v250", "- feat: voice input (#1)")];
    const { entries, read } = collectEntries(state(), {
      changelog: "",
      releases,
    });
    expect(entries).toEqual([]);
    expect(read.ios).toEqual([]);
  });

  it("reads mobile notes after processed and up to the public build only", () => {
    const releases = [
      release("ios-v251", "- feat: beyond the public build"),
      release("ios-v250", "- feat: voice input (#1)"),
      release("ios-v249", "- feat: draft build", { draft: true }),
      release("ios-v248", "- chore(deps): bump vite"),
      release("ios-v247", "- feat: already processed"),
      release("android-v83", "- fix: android crash on resume"),
    ];
    const { entries, read, nextState } = collectEntries(
      state({
        ios: { processed: 247, public: 250 },
        android: { processed: 82, public: 83 },
      }),
      { changelog: "", releases },
    );
    expect(entries.map((e: { id: string }) => e.id)).toEqual([
      "ios-250-1",
      "android-83-1",
    ]);
    expect(read.ios).toEqual([250, 248]);
    expect(nextState.ios).toEqual({ processed: 250, public: 250 });
    expect(nextState.android).toEqual({ processed: 83, public: 83 });
  });
});

describe("fetchAllReleases", () => {
  it("reads every page until a short page", async () => {
    const pages: Record<number, object[]> = {
      1: Array(100).fill(release("ios-v1", "")),
      2: [release("ios-v2", "")],
    };
    const asked: number[] = [];
    const all = await fetchAllReleases(async (page: number) => {
      asked.push(page);
      return pages[page] ?? [];
    });
    expect(all).toHaveLength(101);
    expect(asked).toEqual([1, 2]);
  });
});
