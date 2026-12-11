// Code rules for the website editor. Dependency-free on purpose: the publish
// job copies this file out of a pristine `main` checkout and runs it against
// the AI job's patch without `npm ci`, so no code from the patch ever runs.
//
//   node scripts/website-sync/validate.mjs   # validate the working tree vs HEAD
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";

export const LOCALES = ["en", "ar", "he", "ru"];
export const LOCALE_FILES = LOCALES.map((l) => `locales/${l}.json`);
export const STATE_FILE = ".github/website-sync-state.json";
const MDX_RE = /^content\/docs\/[a-z0-9-]+\.mdx$/;

export const MAX_EDITS = 20;
export const MAX_REPLACE_CHARS = 1500;
const MAX_MDX_CHANGED_LINES = 60;

// Key paths the editor may never change: the privacy policy and support copy.
const PROTECTED_SEGMENT = /^(privacy|support)/i;

const FORBIDDEN = [
  [/^\s*(import|export)\s/m, "an import/export statement"],
  [/<script/i, "<script"],
  [/\$\{/, "${"],
  [/\bon[a-z]+\s*=/i, "an event-handler attribute"],
  [/javascript:/i, "a javascript: URL"],
  [/\[skip-ci\]/i, "[skip-ci]"],
];

// Every link form Markdown, MDX or GitHub renders, not only http(s): markdown
// link targets (relative ones included), angle autolinks, www. autolinks,
// protocol-relative URLs and non-web schemes. The multiset must not change.
const URL_RE =
  /https?:\/\/[^\s)"'<>\]]+|\]\([^)\s]*|<[a-z][a-z0-9+.-]*:[^>\s]*>|\bwww\.[^\s)"'<>\]]+|(?<![:\w/])\/\/[^\s)"'<>\]]+|\b(?:data|vbscript|file|ftp|tel):[^\s)"'<>\]]*/gi;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]*\w/g;

export class ValidationError extends Error {
  constructor(errors) {
    super(`website-sync code rules failed:\n- ${errors.join("\n- ")}`);
    this.errors = errors;
  }
}

/** Removes text that would act on GitHub: `[skip-ci]`, @mentions, #N references. */
export function sanitize(text) {
  return String(text)
    .replace(/\[skip-ci\]/gi, "")
    .replace(/(^|[^\w.+-])@([A-Za-z0-9][\w-]*)/g, "$1$2")
    .replace(/(^|[^&])#(\d+)\b/g, "$1$2") // #5 and owner/repo#5, not &#39;
    .replace(/\bGH-(\d+)/gi, "GH $1");
}

export function isAllowedPath(path) {
  if (typeof path !== "string" || path.includes("\\")) return false;
  if (posix.normalize(path) !== path || path.startsWith("/")) return false;
  if (path.split("/").includes("..")) return false;
  return LOCALE_FILES.includes(path) || MDX_RE.test(path);
}

// ---------------------------------------------------------------- JSON

/**
 * Scans JSON text and returns every leaf as path -> {start, end, value}, where
 * start/end are the raw token's offsets. Lets an edit replace one string token
 * without reformatting the rest of the file.
 */
export function scanJson(text) {
  const leaves = new Map();
  let i = 0;
  const ws = () => {
    while (/\s/.test(text[i] ?? "")) i++;
  };
  const str = () => {
    const start = i++;
    while (text[i] !== '"') {
      if (i >= text.length) throw new SyntaxError("unterminated string");
      i += text[i] === "\\" ? 2 : 1;
    }
    i++;
    return { start, end: i, value: JSON.parse(text.slice(start, i)) };
  };
  const value = (path) => {
    ws();
    const c = text[i];
    if (c === "{") {
      i++;
      ws();
      if (text[i] === "}") return void i++;
      for (;;) {
        ws();
        if (text[i] !== '"') throw new SyntaxError(`expected key at ${i}`);
        const key = str().value;
        ws();
        if (text[i++] !== ":") throw new SyntaxError(`expected : at ${i}`);
        value(path ? `${path}.${key}` : key);
        ws();
        if (text[i] === ",") i++;
        else if (text[i++] === "}") return;
        else throw new SyntaxError(`expected , or } at ${i}`);
      }
    }
    if (c === "[") {
      i++;
      ws();
      if (text[i] === "]") return void i++;
      for (let n = 0; ; n++) {
        value(`${path}.${n}`);
        ws();
        if (text[i] === ",") i++;
        else if (text[i++] === "]") return;
        else throw new SyntaxError(`expected , or ] at ${i}`);
      }
    }
    if (c === '"') return void leaves.set(path, str());
    const m = /^(-?\d+(\.\d+)?([eE][+-]?\d+)?|true|false|null)/.exec(
      text.slice(i),
    );
    if (!m) throw new SyntaxError(`unexpected token at ${i}`);
    const start = i;
    i += m[0].length;
    leaves.set(path, { start, end: i, value: JSON.parse(m[0]) });
  };
  JSON.parse(text); // authoritative syntax check
  value("");
  return leaves;
}

/** Replaces the string at `key` in JSON text, keeping all other bytes. */
export function setJsonString(text, key, next) {
  const leaf = scanJson(text).get(key);
  if (!leaf || typeof leaf.value !== "string") return null;
  return (
    text.slice(0, leaf.start) + JSON.stringify(next) + text.slice(leaf.end)
  );
}

const isProtectedKey = (key) =>
  key.split(".").some((s) => PROTECTED_SEGMENT.test(s));

const tokens = (s, re) => (s.match(re) ?? []).slice().sort();
const sameList = (a, b) =>
  a.length === b.length && a.every((x, n) => x === b[n]);

function checkAddedText(where, oldText, newText, errors) {
  for (const [re, label] of FORBIDDEN) {
    if (re.test(newText) && !re.test(oldText))
      errors.push(`${where}: adds ${label}`);
  }
  if (!sameList(tokens(oldText, URL_RE), tokens(newText, URL_RE)))
    errors.push(`${where}: changes, adds or removes a URL`);
  if (!sameList(tokens(oldText, EMAIL_RE), tokens(newText, EMAIL_RE)))
    errors.push(`${where}: changes, adds or removes an email address`);
}

function validateLocale(path, before, after, errors) {
  let a;
  let b;
  try {
    a = scanJson(before);
    b = scanJson(after);
  } catch (e) {
    return errors.push(`${path}: does not parse as JSON (${e.message})`);
  }
  if (!sameList([...a.keys()].sort(), [...b.keys()].sort()))
    return errors.push(`${path}: key set differs from the baseline`);
  let changed = 0;
  for (const [key, leaf] of a) {
    const next = b.get(key).value;
    if (next === leaf.value) continue;
    changed++;
    const where = `${path} ${key}`;
    if (typeof leaf.value !== "string" || typeof next !== "string") {
      errors.push(`${where}: only string values may change`);
      continue;
    }
    if (isProtectedKey(key))
      errors.push(`${where}: privacy and support text is protected`);
    if (next.length > MAX_REPLACE_CHARS)
      errors.push(
        `${where}: value longer than ${MAX_REPLACE_CHARS} characters`,
      );
    if (!next.trim()) errors.push(`${where}: value is empty`);
    checkAddedText(where, leaf.value, next, errors);
    // ICU placeholders ({count}) and rich-text tags (<b>) must survive as-is.
    if (
      !sameList(
        tokens(leaf.value, /\{[^}]*\}|<[^>]*>/g),
        tokens(next, /\{[^}]*\}|<[^>]*>/g),
      )
    )
      errors.push(`${where}: changes a {placeholder} or <tag>`);
  }
  if (changed > MAX_EDITS)
    errors.push(
      `${path}: ${changed} values changed, over the cap of ${MAX_EDITS}`,
    );
}

// ---------------------------------------------------------------- MDX

const FENCE_RE = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const INLINE_CODE_RE = /`[^`\n]+`/g;

function splitMdx(text) {
  const fences = text.match(FENCE_RE) ?? [];
  const noFences = text.replace(FENCE_RE, "");
  const inline = (noFences.match(INLINE_CODE_RE) ?? []).sort();
  const prose = noFences.replace(INLINE_CODE_RE, "");
  const fm = /^---\n([\s\S]*?)\n---/.exec(prose);
  const fmKeys = fm ? fm[1].split("\n").map((l) => l.split(":")[0]) : [];
  return { fences, inline, prose, fmKeys };
}

function validateMdx(path, before, after, errors) {
  const a = splitMdx(before);
  const b = splitMdx(after);
  if (!sameList(a.fences, b.fences))
    errors.push(`${path}: changes a code block`);
  if (!sameList(a.inline, b.inline))
    errors.push(`${path}: changes inline code`);
  if (!sameList(a.fmKeys, b.fmKeys))
    errors.push(`${path}: changes frontmatter keys`);
  const jsx = (s) => tokens(s, /<[^>]*>?|[{}]|^\s*(import|export)\b.*$/gm);
  if (!sameList(jsx(a.prose), jsx(b.prose)))
    errors.push(
      `${path}: adds, removes or changes JSX, {expressions} or imports outside code blocks`,
    );
  const oldLines = new Set(a.prose.split("\n"));
  const added = b.prose.split("\n").filter((l) => !oldLines.has(l));
  if (added.length > MAX_MDX_CHANGED_LINES)
    errors.push(`${path}: ${added.length} lines changed, over the cap`);
  checkAddedText(path, a.prose, b.prose, errors);
}

// ---------------------------------------------------------------- state

function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v ?? "");
  return m ? m.slice(1).map(Number) : null;
}
export function compareVersions(a, b) {
  const x = parseVersion(a);
  const y = parseVersion(b);
  for (let n = 0; n < 3; n++) if (x[n] !== y[n]) return x[n] - y[n];
  return 0;
}

const isBuild = (v) => v === null || Number.isInteger(v);
export function checkState(state) {
  const ok =
    state &&
    Object.keys(state).sort().join() === "android,ios,streamer" &&
    parseVersion(state.streamer) &&
    ["ios", "android"].every(
      (p) =>
        state[p] &&
        Object.keys(state[p]).sort().join() === "processed,public" &&
        isBuild(state[p].processed) &&
        isBuild(state[p].public),
    );
  return Boolean(ok);
}

function validateState(before, after, errors) {
  let a;
  let b;
  try {
    a = JSON.parse(before);
    b = JSON.parse(after);
  } catch {
    return errors.push(`${STATE_FILE}: does not parse as JSON`);
  }
  if (!checkState(b)) return errors.push(`${STATE_FILE}: wrong shape`);
  if (!checkState(a))
    return errors.push(`${STATE_FILE}: baseline has the wrong shape`);
  if (compareVersions(b.streamer, a.streamer) < 0)
    errors.push(`${STATE_FILE}: streamer version goes backwards`);
  for (const p of ["ios", "android"]) {
    if (b[p].public !== a[p].public)
      errors.push(`${STATE_FILE}: ${p}.public is set by hand only`);
    if ((b[p].processed ?? 0) < (a[p].processed ?? 0))
      errors.push(`${STATE_FILE}: ${p}.processed goes backwards`);
    if (b[p].public !== null && b[p].processed > b[p].public)
      errors.push(`${STATE_FILE}: ${p}.processed passes ${p}.public`);
  }
}

// ---------------------------------------------------------------- whole change

/**
 * Validates a change as two maps of path -> file text. `before` holds HEAD
 * content (null for a file that did not exist), `after` the new content (null
 * for a deleted file). Returns the list of errors; empty means it passes.
 */
export function validateChange(before, after) {
  const errors = [];
  for (const path of Object.keys(after)) {
    const a = before[path];
    const b = after[path];
    if (a === b) continue;
    if (path === STATE_FILE) {
      if (a == null || b == null)
        errors.push(`${STATE_FILE}: must exist before and after`);
      else validateState(a, b, errors);
      continue;
    }
    if (!isAllowedPath(path)) {
      errors.push(`${path}: outside the allowlist`);
      continue;
    }
    if (a == null) errors.push(`${path}: new files are not allowed`);
    else if (b == null) errors.push(`${path}: deleting files is not allowed`);
    else if (path.endsWith(".json")) validateLocale(path, a, b, errors);
    else validateMdx(path, a, b, errors);
  }
  return errors;
}

/**
 * Applies edits `{file, find, replace}` to `files` (path -> text) and returns
 * the new map; `files` is left untouched. For locale JSON `find` is an existing
 * key path; for MDX it is text that must occur exactly once. Throws a
 * ValidationError listing every bad edit, so nothing is applied unless all are.
 * @param {any[]} edits {file, find, replace} objects from the model, unchecked
 * @param {Record<string, string>} files
 * @param {{allowFiles?: ((path: string) => boolean) | null}} [options]
 */
export function applyEdits(edits, files, { allowFiles = null } = {}) {
  const errors = [];
  const next = { ...files };
  if (edits.length > MAX_EDITS)
    errors.push(`${edits.length} edits, over the cap of ${MAX_EDITS}`);
  for (const [n, edit] of edits.entries()) {
    const where = `edit ${n + 1} (${edit.file})`;
    const replace = sanitize(edit.replace ?? "");
    if (!isAllowedPath(edit.file) || (allowFiles && !allowFiles(edit.file))) {
      errors.push(`${where}: file outside the allowlist`);
      continue;
    }
    if (!(edit.file in next)) {
      errors.push(`${where}: file not found`);
      continue;
    }
    if (!edit.find) {
      errors.push(`${where}: empty find`);
      continue;
    }
    if (replace.length > MAX_REPLACE_CHARS) {
      errors.push(`${where}: replacement over ${MAX_REPLACE_CHARS} characters`);
      continue;
    }
    if (edit.file.endsWith(".json")) {
      const out = setJsonString(next[edit.file], edit.find, replace);
      if (out === null) {
        errors.push(`${where}: no string at key path "${edit.find}"`);
        continue;
      }
      next[edit.file] = out;
      continue;
    }
    const count = next[edit.file].split(edit.find).length - 1;
    if (count !== 1) {
      errors.push(`${where}: find text occurs ${count} times, not once`);
      continue;
    }
    next[edit.file] = next[edit.file].replace(edit.find, () => replace);
  }
  errors.push(...validateChange(files, next));
  if (errors.length) throw new ValidationError(errors);
  return next;
}

// ---------------------------------------------------------------- CLI

function gitChangedFiles() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  const out = git("status", "--porcelain=v1", "-z", "--untracked-files=all");
  const paths = new Set();
  const recs = out.split("\0").filter(Boolean);
  for (let n = 0; n < recs.length; n++) {
    paths.add(recs[n].slice(3));
    // A rename or copy is followed by a bare record holding the source path.
    if (/^[RC]/.test(recs[n])) paths.add(recs[++n]);
  }
  const before = {};
  const after = {};
  for (const p of paths) {
    try {
      before[p] = git("show", `HEAD:${p}`);
    } catch {
      before[p] = null;
    }
    after[p] = existsSync(p) ? readFileSync(p, "utf8") : null;
  }
  return { before, after };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { before, after } = gitChangedFiles();
  const errors = validateChange(before, after);
  const changed = Object.keys(after).filter((p) => before[p] !== after[p]);
  if (!changed.includes(STATE_FILE))
    errors.push(`${STATE_FILE}: must change in every editor PR`);
  if (errors.length) {
    console.error(new ValidationError(errors).message);
    process.exit(1);
  }
  console.log(
    `website-sync code rules passed for ${changed.length} file(s): ${changed.join(", ")}`,
  );
}
