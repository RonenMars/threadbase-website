// Collects the release entries the editor may write about. All of it is
// untrusted text: it is cleaned and sanitized here, and the model only ever
// sees it as data.
import { compareVersions, sanitize } from "./validate.mjs";

// Changelog section headings, as semantic-release writes them.
const SECTION_TYPES = {
  features: "feat",
  "bug fixes": "fix",
  "performance improvements": "perf",
  reverts: "revert",
  "breaking changes": "breaking",
  "miscellaneous chores": "chore",
  "continuous integration": "ci",
  tests: "test",
  documentation: "docs",
  "build system": "build",
  "code refactoring": "refactor",
};
const DROPPED_TYPES = new Set([
  "chore",
  "ci",
  "test",
  "docs",
  "build",
  "refactor",
]);

function cleanText(text) {
  return sanitize(
    text
      .replace(/,\s*closes .*$/i, "")
      .replace(/\s*\(\[[^\]]*\]\([^)]*\)\)/g, "") // ([#12](url)) ([abc1234](url))
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\s*\(#\d+\)/g, "")
      .replace(/\*\*([^*]+):\*\*/, "$1:")
      .trim(),
  );
}

/** Parses a semantic-release CHANGELOG.md into [{version, entries}]. */
export function parseChangelog(md) {
  const releases = [];
  let type = null;
  for (const line of md.split("\n")) {
    const heading = /^#{1,2} \[?(\d+\.\d+\.\d+)\]?/.exec(line);
    if (heading) {
      releases.push({ version: heading[1], entries: [] });
      type = null;
      continue;
    }
    const section = /^### (.+)$/.exec(line);
    if (section) {
      const name = section[1].trim().toLowerCase();
      type = SECTION_TYPES[name] ?? name;
      continue;
    }
    const item = /^\* (.+)$/.exec(line);
    if (item && releases.length && type)
      releases.at(-1).entries.push({ type, text: cleanText(item[1]) });
  }
  return releases;
}

/** Parses mobile release notes: `- type(scope): text (#N)` bullet lines. */
export function parseReleaseNotes(body) {
  const entries = [];
  for (const line of (body ?? "").split("\n")) {
    const item = /^\s*[-*] (.+)$/.exec(line);
    if (!item) continue;
    const cc = /^(\w+)(?:\(([^)]*)\))?!?: (.+)$/.exec(item[1]);
    entries.push(
      cc
        ? {
            type: cc[1].toLowerCase(),
            text: cleanText(cc[2] ? `${cc[2]}: ${cc[3]}` : cc[3]),
          }
        : { type: "note", text: cleanText(item[1]) },
    );
  }
  return entries;
}

const isUserVisible = (e) =>
  !DROPPED_TYPES.has(e.type) && !/\bbump\b/i.test(e.text) && e.text.length > 0;

function mobileBuilds(releases, platform, { processed, public: last }) {
  // D3: no mobile notes until the user records the first public build.
  if (last === null) return [];
  return releases
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => ({
      build: Number(new RegExp(`^${platform}-v(\\d+)$`).exec(r.tag_name)?.[1]),
      body: r.body,
    }))
    .filter((r) => r.build > (processed ?? 0) && r.build <= last)
    .sort((a, b) => b.build - a.build);
}

/**
 * Picks the entries newer than `state`. Returns the user-visible entries (each
 * with a stable id the model cites as a source), every version and build read,
 * and the state to record once the PR merges.
 */
export function collectEntries(state, { changelog, releases }) {
  const entries = [];
  const add = (prefix, list) =>
    list.filter(isUserVisible).forEach((e, n) => {
      entries.push({ id: `${prefix}-${n + 1}`, type: e.type, text: e.text });
    });

  const streamer = parseChangelog(changelog)
    .filter((r) => compareVersions(r.version, state.streamer) > 0)
    .sort((a, b) => compareVersions(b.version, a.version));
  for (const r of streamer) add(`streamer-${r.version}`, r.entries);

  const nextState = structuredClone(state);
  if (streamer.length) nextState.streamer = streamer[0].version;
  const read = {
    streamer: streamer.map((r) => r.version),
    ios: [],
    android: [],
  };
  for (const platform of ["ios", "android"]) {
    const builds = mobileBuilds(releases, platform, state[platform]);
    for (const b of builds)
      add(`${platform}-${b.build}`, parseReleaseNotes(b.body));
    read[platform] = builds.map((b) => b.build);
    if (builds.length) nextState[platform].processed = builds[0].build;
  }
  return { entries, read, nextState };
}

/** Reads every page of a GitHub list endpoint; `fetchPage(n)` returns page n. */
export async function fetchAllReleases(fetchPage, perPage = 100) {
  const all = [];
  for (let page = 1; ; page++) {
    const items = await fetchPage(page, perPage);
    all.push(...items);
    if (items.length < perPage) return all;
  }
}
