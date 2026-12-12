# Hosted services and the "Threadbase can't read your sessions" claim

**Status as of 2026-12-12: we host two things, and neither receives a session it can read.**

- **The web app's static files**, at app.threadbase.sh (beta). This is delivery only: the browser downloads the app from us, then talks straight to streamers the user runs. The host never receives session traffic, but whoever controls it could change the code a browser loads, and the site says so.
- **The Threadbase Relay**, optional and off by default. By default no session traffic goes through a Threadbase-operated server.

The relay is a side service for people who want the simplest setup, with no tunnel, port forwarding or VPN.
It only exists for a user who turns it on.
That holds for stable streamer releases only: the `next` channel turned the relay on by default in [streamer #1067](https://github.com/RonenMars/threadbase-streamer/pull/1067), and the app's per-server relay switch is on by default, so every "by default" and "turn it on" claim listed here must change before #1067 reaches the streamer's `main`.

This file used to list the claims a hosted service would falsify, and said not to hedge them early.
The relay is that event, so the claims below were changed together in one pass.
It stays as the checklist for the next change in this area: anything that adds a Threadbase-operated server to a path the site describes.

## The rule

The site leads with **"Threadbase can't read your sessions."** and the default story is self-hosting.
It replaced "Nothing leaves your machines.", which was never true as an absolute: sessions stream to the phone, push tokens go to Expo, and the relay carries encrypted traffic for anyone who turns it on.
Every statement about the relay has to stay true for both kinds of user, the one who never turns it on and the one who does.

- Keep **delivery** and **traffic** apart. "We host the web app's files" and "your sessions go only to your own streamer" are both true, so never write "we host nothing" or "there is no Threadbase server".
- Do not give the web app the phone app's guarantees. It has no Keychain or Keystore, push, Live Activities or biometric lock, it cannot use the relay, and a streamer added by URL and API key relies on HTTPS alone, without the Noise handshake.
- Say **"by default"** or **"unless you turn on the optional relay"** rather than an absolute the relay breaks.
- Say what the relay can and cannot see. It cannot read prompts, transcripts, approvals, files or terminal output, and holds no key that could. It can see connection metadata: the client's IP address, a route id derived from the streamer's public key, request method and path, timing and byte counts.
- Never replace a true statement with a vague one. "Your data is private" is worse than the specific sentence.
- Call the relay a beta, and never imply it is on. On the streamer's `main` the `relay` feature flag is off until the user says yes (`src/feature-flags.ts`).

## Where the claims live

All in `locales/*.json` unless noted, with he/ar/ru counterparts that must change together (the docs are English-only).

| Key | What it says now |
|---|---|
| `home.hero.subheadline` | Makes no privacy or relay claim since the 2026-11-02 search-first rewrite (it used to end with "Threadbase can't read your sessions."). Keep it that way, or add the claim to this table. |
| `pages.lp.strengths[2].body`, `pages.lp.technicalDetails` | Connections to the user's machine are end-to-end encrypted and direct by default. Expandable details say that phones paired with encryption use Noise, that each paired device gets its own token (not "revocable": a revoked phone keeps the shared API key, threadbase-streamer#1319), that only a paired device allowed to control sessions can take one over, and that an optional relay can carry the encrypted connection. They also say ordinary push notifications never carry prompts or output while optional iOS Live Activities carry a session title and a short output excerpt (matching `pages.privacy.pushBody`). |
| `home.security.heading` | Leads with "Threadbase can't read your sessions." |
| `home.security.description` | By default the phone talks straight to the streamer; no Threadbase server in between. Also carries the encryption claim the hero used to make: end-to-end encrypted by default (Noise IK, X25519, ChaCha20-Poly1305) between a phone or browser and each streamer. |
| `home.security.cantSee[0]` | Never readable by Threadbase. We host the web app's static files, but session traffic goes only to the user's streamer unless the optional relay is on, and then only as encrypted bytes. |
| `home.security.cantSee[4]` | Keys live in the Keychain and Keystore on iOS and Android, and in browser storage, which protects them less, in the web app. |
| `home.security.scopeNote` | Says we host the web app's code and what controlling that host would allow. Describes the relay as an optional, off-by-default side service and what it can see. |
| `home.honestCons.items[1]`, `items[3]` | The user brings their own tunnel or turns on the relay; the web app needs HTTPS and `browser_cors`, can't use the relay, and has no push, Live Activities or biometric lock. |
| `home.faq.items[1].answer` | No open ports: LAN pairing works in the phone app; from another network, the user's own tunnel or the optional relay. |
| `home.faq.items[4]`–`items[7]` | The web app: where it runs, which browsers, when it is end-to-end encrypted and who could change its code, and why a LAN streamer needs HTTPS. |
| `home.faq.items[8].answer` | Anonymous diagnostics is off by default; the web app sends nothing to Sentry. |
| `home.faq.items[9].answer` | "Self-host the streamer on your own machines." Still true as written; revisit when the relay's pricing or limits are decided. |
| `pages.support.privacyBeforeLink` | Thin client for streamers you host; connects straight to them by default; optional relay in beta, off in stable streamer releases. We host the web app's files, but sessions never pass through that host. Crash reports are opt-in, and the web app sends none. |
| `pages.privacy.subProcessors` | Expo, Apple, Sentry, MailerLite, Fly.io, Vercel and Google. A new hosted piece usually means a new entry here. |
| `pages.privacy` | Section 7 covers the relay; Fly.io is listed as a sub-processor; section 1, the traffic list and "What we do not collect" are scoped to "by default". Section 8 covers the web app (browser storage, no Sentry, no push, no biometric lock, browser permissions). Section 9 covers website analytics (Google Analytics 4 after consent, Vercel Web Analytics and Speed Insights); Google is listed as a sub-processor and Vercel's entry covers analytics as well as hosting. Its retention entry (2 months event data, 14 months cookie and identifier data) and its Google signals entry (off) mirror the GA4 property settings; change them together with the property. |
| `content/docs/index.mdx` | Callout describes the optional relay and what it sees. |
| `.agents/product-marketing.md` | "self-hosted by default (optional relay)" in the proof points. |

Outside this repo, kept in step with this file (reported, not edited from here):

- `docs/FEATURES.md`, `README.md` and `docs/no-hosted-service.md` (threadbase-mobile) describe the relay as a beta and must change in the same pass.

## What else the relay drags in

- **The privacy policy has a new processor.** Fly.io hosts the relay, in Amsterdam (`primary_region = "ams"` in `threadbase-relay/fly.toml`). The policy's sub-processor list is Expo, Apple, Sentry, MailerLite, Fly.io, Vercel and Google (Google Analytics, website only, consent-gated).
- **Policy changes go through the repo's own tooling.** Editing `pages.privacy` turns `tests/privacy-meta.test.ts` red until `npm run bump-privacy-date` has run. See `docs/plans/2026-09-06-privacy-content-hash.md`.
- **Sentry's IP setting is per-project.** The `threadbase` project has "Prevent Storing of IP Addresses" enabled. A relay reporting into a *new* Sentry project starts without it, so turn it on at project creation; it only affects events ingested afterwards.
- **The web app sends nothing to Sentry, and section 8 says so.** The deployed web build (`threadbase-web` on Vercel, from `tb-mobile`) has no `EXPO_PUBLIC_SENTRY_DSN`, so `isDsnConfigured()` compiles to `false`. Section 8, section 3's intro and "What we do not collect" all state it. Adding that variable to the Vercel project makes those sentences false: change the policy first, and write the §17 clause about Sentry not using a visitor's IP as a substitute identity on web.
- **The web app's QR scanner contacts no third party, and the policy no longer mentions jsDelivr.** In a browser without a built-in `BarcodeDetector`, `expo-camera` loads the `barcode-detector` polyfill, whose default fetches its `zxing-wasm` file from `fastly.jsdelivr.net`. `tb-mobile` bundles that file with the web build and overrides the location in `services/qr-decoder.web.ts` (tb-mobile#1732, PR #1734). If that override is removed, or `barcode-detector` is upgraded so the override stops applying, the request returns and section 8 and "What we do not collect" must name jsDelivr again. tb-mobile's Web E2E test fails on any third-party request from the scanner, so check it before changing this sentence either way.
- **Re-check the facts before each change.** The relay's logging and hosting are defined by `threadbase-relay` (`src/`, `fly.toml`) and `tb-streamer/docs/architecture/2026-10-04-threadbase-relay.md` (sections 4, 6, 7, 9). Copy comes from there, not from memory.

## Before the relay-copy PR can merge

- **No mailing address is published.** The footer names the operator and gives `privacy@threadbase.sh` only (`pages.privacy.operatorBody`, all four locales). Whether that is enough is a lawyer item below, so do not merge before it is answered.
- **Operator identity.** The policy names the operator as an individual, Ronen Mars, with no company and `privacy@threadbase.sh` as the contact. Other pages keep `support@threadbase.sh`.
- **Lawyer items, still open:** whether an EU representative is needed (GDPR Art. 27) and whether the DSA trader rules apply; the controller role for the relay; the retention figures; Israeli privacy law, including Amendment 13; the App Store and Google Play data labels.
- **Fly.io DPA** has been requested and is not yet answered. The policy cites the EU–US Data Privacy Framework certification, not a DPA.
- **Retention figures are the hosting provider's:** application logs up to 7 days, managed metrics up to about 15 days. Re-check them with `fly` before merging.
- **Re-check the relay facts** against `threadbase-relay` main (last checked at `7b9cccf`). The deployed Fly build predates the logging changes in #7–#9 and #12, so the policy describes the build that has to be deployed first.
- **The relay is free and the FAQ is unchanged.**
