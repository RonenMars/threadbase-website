# Website sync

`.github/workflows/website-sync.yml` reads new streamer and mobile release notes, asks Claude whether the site copy should change, and opens a PR on `bot/release-sync` when it should.
It never merges, approves or enables auto-merge: every PR waits for a human review.

## What a run does

1. **Sources.** `scripts/website-sync/sources.mjs` reads the streamer `CHANGELOG.md` and the mobile GitHub releases, keeps only versions newer than `.github/website-sync-state.json`, and drops entries no visitor would notice (chore, ci, test, docs, build, refactor, dependency bumps).
   No new entries means no API call and no PR.
2. **Call 1, write** (`scripts/website-sync/editor.mjs`): Claude proposes edits to `locales/en.json` and `content/docs/*.mdx`, each citing the entry ids it relies on.
3. **Call 2, translate:** the changed English keys, and only those, are translated into ar, he and ru, each with an English back-translation for the reviewer.
4. **Code rules** (`scripts/website-sync/validate.mjs`): file allowlist, no new or removed keys, no privacy or support text, URLs, emails, placeholders, tags, code, JSX and frontmatter unchanged, size caps.
   A failure is fed back to call 1, up to 2 retries, then the run fails without writing anything.
5. **Call 3, review:** a separate call checks every claim against its sources.
   A rejection is fed back to call 1; still rejected after 2 retries, the PR opens as a draft listing the problems.
6. **Publish:** the edits and the new state are committed to `bot/release-sync` and the PR opens with the sources, translations, token usage and a checklist.

When call 1 finds nothing user-visible, the state file is not advanced, so the same entries are read again next run.
That costs one call a week until a release changes something; advance the streamer version in the state file by hand to skip them.

## Safety model

Release notes are commit titles, so the model input is untrusted.
The defences do not rely on the model behaving:

- The `edit` job holds `ANTHROPIC_API_KEY` and has a read-only `GITHUB_TOKEN`; it cannot push.
  The `publish` job holds the GitHub App key and never runs code from the change.
- `publish` copies `validate.mjs` from `main` before applying the patch, then re-runs it, so a patch cannot weaken the rules that check it.
  The validator has no dependencies, so `publish` skips `npm ci`.
- The model has no tools.
  Its output is JSON in a fixed schema, and only `locales/{en,ar,he,ru}.json`, `content/docs/*.mdx` and the state file can change.
- Text that reaches the PR is stripped of `[skip-ci]`, `@mentions` and `#123` references.
  CI ignores `[skip-ci]` on `bot/release-sync` PRs anyway.
- One open bot PR at a time: a run stops when a `bot/release-sync` PR is open.
- `.github/CODEOWNERS` names the owner for every path.
- Actions are pinned to full commit SHAs (version in the trailing comment).
  Dependabot here watches npm only, so bump the pins by hand.

## One-time setup (owner)

1. **GitHub App** (Settings → Developer settings → GitHub Apps → New):
   - Repository permissions: Contents read and write, Pull requests read and write, Metadata read.
     Nothing else, no webhook.
   - Install it on `threadbase-website` only.
   - Note the Client ID and generate a private key.
2. **Environments** (repo Settings → Environments), both with deployment branches limited to `main`:
   - `website-ai`: secret `ANTHROPIC_API_KEY`.
   - `website-publish`: variable `RELEASE_SYNC_APP_CLIENT_ID`, secret `RELEASE_SYNC_APP_PRIVATE_KEY` (the whole `.pem`).
     It must be the `.pem` the GitHub App's Credentials page gives (`BEGIN RSA PRIVATE KEY`), not an OpenSSH key: `actions/create-github-app-token` rejects that format.
3. **State file:** before merging this workflow, check that `.github/website-sync-state.json` still holds the latest streamer version and mobile builds, and update it if they moved, so the first run starts from now.

The `main` ruleset needs no change: the App pushes `bot/release-sync`, not `main`, and the PR is merged by hand.

## Running it

From Actions → Website sync → Run workflow, on `main`:

1. **Count tokens first** (`count_tokens: true`): free.
   The summary shows call 1's input tokens and a price at $4 per million input tokens.
   Calls 2 and 3 are much smaller; output is $20 per million.
   Retries repeat calls.
2. **Dry run** (`dry_run: true`, the default): real API calls, so it costs money, but no PR.
   The job summary shows the proposed PR body and diff.
3. **Real run** (`dry_run: false`): opens the PR.

The schedule (`0 4 * * 0`, Sundays 04:00 UTC) is on.
A scheduled run has no inputs, so it is a real run: it costs money and opens the PR when the model proposes edits.
It was turned on before any real run had produced a PR, so the first PR it opens is also the first time the publish job runs on real data; review that one closely.
To turn it off, comment out the `schedule:` block in `.github/workflows/website-sync.yml`.
GitHub disables scheduled workflows in a public repo after 60 days without repository activity; re-enable it from the Actions tab if that happens.

## Model and costs

All three calls use `claude-opus-5-5` with adaptive thinking (effort high for write and review, medium for translation) and structured JSON output.
They send the `server-side-fallback-2026-07-01` beta with `fallbacks: "default"`: if the model declines a request, the API retries it on its default fallback model.
The model that actually answered is shown per call in the usage table.
A refusal or a `max_tokens` stop fails the run.

## Reading the model conversation (Langfuse)

Optional tracing sends each model call's prompt, reply and token counts to Langfuse, grouped as one `website-sync` trace per run with a link back to the Actions run.
It is off unless both keys are set, and a tracing failure only logs a warning.
To turn it on, add to the `website-ai` environment the secrets `LANGFUSE_PUBLIC_KEY` and `LANGFUSE_SECRET_KEY` and, for the EU or US region or a self-hosted server, the variable `LANGFUSE_BASE_URL`.
What leaves the runner is the same public release notes and site copy that already go to Anthropic, never visitor data.
`count_tokens` runs make no model call, so they send no trace.

The site's privacy policy is unaffected: the workflow sends Anthropic only public release notes and site copy, never visitor data.

## Mobile releases (D3)

Mobile builds reach testers before the public, so mobile release notes are skipped until a public build is recorded.
When a build ships publicly, set `public` for that platform in `.github/website-sync-state.json` by hand, for example `"ios": {"processed": 247, "public": 251}`.
The next run then reads builds after `processed` up to and including `public`.
The workflow never sets `public` itself, and the validator rejects a change to it.
