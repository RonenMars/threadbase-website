// Entry point for the AI job of .github/workflows/website-sync.yml.
//
//   node scripts/website-sync/run.mjs                 # full run (paid API calls)
//   node scripts/website-sync/run.mjs --count-tokens  # measure call 1's input; free
//
// Needs ANTHROPIC_API_KEY for the API steps; GITHUB_TOKEN is optional (public
// repos) and only read. Writes the edited files and the new state into the
// working tree, and the PR title and body into $WEBSITE_SYNC_OUT.
import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import {
  buildPr,
  MODEL,
  ModelStopError,
  runEditor,
  usageTable,
  writerRequest,
} from "./editor.mjs";
import { collectEntries, fetchAllReleases } from "./sources.mjs";
import { initTracing, shutdownTracing } from "./trace.mjs";
import {
  checkState,
  LOCALE_FILES,
  STATE_FILE,
  ValidationError,
} from "./validate.mjs";

const STREAMER = "RonenMars/threadbase-streamer";
const MOBILE = "RonenMars/threadbase-mobile";
const BOT_BRANCH = "bot/release-sync";
const REPO = process.env.GITHUB_REPOSITORY ?? "RonenMars/threadbase-website";
const OUT = process.env.WEBSITE_SYNC_OUT ?? "website-sync-out";

// Prints to the log (where a leading ::notice:: or ::error:: annotates the run)
// and appends the same text, without that prefix, to the job summary.
function summary(text) {
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `${text.replace(/^::\w+::/, "")}\n`,
    );
  console.log(text);
}
function output(name, value) {
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function github(path, accept = "application/vnd.github+json") {
  const headers = { Accept: accept, "X-GitHub-Api-Version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN)
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${path}: HTTP ${res.status}`);
  return accept.endsWith("raw") ? res.text() : res.json();
}

async function main() {
  const countOnly = process.argv.includes("--count-tokens");

  // Never overwrite a bot PR the user may be editing.
  const open = await github(
    `repos/${REPO}/pulls?state=open&head=${REPO.split("/")[0]}:${BOT_BRANCH}`,
  );
  if (open.length) {
    summary(
      `::notice::A ${BOT_BRANCH} PR is already open (${open[0].html_url}). Merge or close it first; nothing was done.`,
    );
    return output("result", "open-pr");
  }

  const state = JSON.parse(readFileSync(STATE_FILE, "utf8"));
  if (!checkState(state)) throw new Error(`${STATE_FILE} has the wrong shape`);
  const changelog = await github(
    `repos/${STREAMER}/contents/CHANGELOG.md?ref=main`,
    "application/vnd.github.raw",
  );
  const needMobile = state.ios.public !== null || state.android.public !== null;
  const releases = needMobile
    ? await fetchAllReleases((page, n) =>
        github(`repos/${MOBILE}/releases?per_page=${n}&page=${page}`),
      )
    : [];
  const { entries, read, nextState } = collectEntries(state, {
    changelog,
    releases,
  });

  if (!entries.length) {
    // State is left alone on purpose: the same entries are re-read next run.
    summary(
      `No new user-visible entries after streamer ${state.streamer} (read: ${read.streamer.join(", ") || "none"}). No API call made.`,
    );
    return output("result", "no-entries");
  }

  const files = Object.fromEntries(
    [
      ...LOCALE_FILES,
      ...readdirSync("content/docs")
        .filter((f) => f.endsWith(".mdx"))
        .map((f) => `content/docs/${f}`),
    ].map((p) => [p, readFileSync(p, "utf8")]),
  );
  const client = new Anthropic();

  if (countOnly) {
    const { system, content } = writerRequest(entries, files);
    const { input_tokens } = await client.beta.messages.countTokens({
      model: MODEL,
      system,
      messages: [{ role: "user", content }],
    });
    summary(
      `Call 1 (write) input: ${input_tokens} tokens for ${entries.length} entries, $${((input_tokens * 4) / 1e6).toFixed(3)} at $4 per million. Output, translation and review calls come on top.`,
    );
    return output("result", "counted");
  }

  await initTracing();
  let result;
  try {
    result = await runEditor({ client, entries, files });
  } finally {
    await shutdownTracing();
  }
  if (result.status === "no-edits") {
    // No PR and no state change: the same entries are re-read next run.
    summary(
      `Nothing user-visible to change: ${result.summary}\n\n${usageTable(result.usage)}`,
    );
    return output("result", "no-edits");
  }

  // Every rule has passed by now, so all files are written together.
  for (const [p, text] of Object.entries(result.files))
    if (text !== files[p]) writeFileSync(p, text);
  writeFileSync(STATE_FILE, `${JSON.stringify(nextState, null, 2)}\n`);
  const pr = buildPr({ result, entries, read });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/pr-title.txt`, pr.title);
  writeFileSync(`${OUT}/pr-body.md`, pr.body);
  summary(`# ${pr.title}\n\n${pr.body}`);
  output("result", "edits");
  output("draft", String(result.draft));
}

main().catch((e) => {
  if (e instanceof ValidationError || e instanceof ModelStopError)
    summary(`::error::${e.message}`);
  else if (e instanceof Anthropic.APIError)
    summary(`::error::Anthropic API error ${e.status ?? ""}: ${e.message}`);
  else summary(`::error::${e.message}`);
  process.exit(1);
});
