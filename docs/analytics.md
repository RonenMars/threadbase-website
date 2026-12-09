# Analytics

Three tools run in production only: GA4 (`NEXT_PUBLIC_GA_ID`, default `G-15SJYCF7JM`), Vercel Web Analytics and Vercel Speed Insights.
GA4 is consent-gated: the script loads only after the visitor presses Accept on the banner.
Vercel Web Analytics and Speed Insights are cookieless, so they are not gated.
`components/Analytics.tsx` mounts them in each root layout (`app/[locale]/layout.tsx`, `app/docs/layout.tsx`).
`app/not-found.tsx` and `app/[locale]/global-error.tsx` do not load them.
There is no Google Tag Manager.

## Consent

`components/ConsentBanner.tsx` shows an Accept and Decline banner until the visitor chooses.
`lib/consent.ts` stores the choice in localStorage under `tb-analytics-consent` (`granted` or `denied`).
Decline, or no choice, means GA4 never loads, and `track()` does nothing unless the value is `granted`.
A Cookie settings button in `components/Footer.tsx` reopens the banner, so the visitor can accept or decline again.
Any choice other than `granted` sets `window['ga-disable-<GA_ID>'] = true` (in `components/Analytics.tsx`), which stops an already-loaded GA script from sending hits on the current page.
The choice stays in localStorage, so a declined visitor does not load GA on the next visit.
Existing `_ga` cookies are not deleted; the privacy policy says so.
The docs layout has no footer, so the same `CookieSettingsButton` sits in its nav links (`app/docs/layout.tsx`), and both layouts share the same localStorage choice.
The banner text lives under `consent` in `locales/*.json`; the docs layout passes the English text.

## Events

Send events with `track()` from `lib/analytics.ts`.
It is typed against `AnalyticsEvents` and does nothing outside production.
Add a new event to that type first, then to this table.

| Event | Parameters | Status |
|---|---|---|
| `cta_click` | `cta`, `location` | Wired: hero primary, final CTA |
| `waitlist_signup` | `location` | Wired: newsletter form, on a successful subscribe |
| `language_switch` | `from`, `to` | Wired: both language switcher variants |
| `install_command_copy` | `command` | Wired: copy button on the home QuickStart block (`quick_start`) |
| `docs_search` | `query_length` | Wired: `components/DocsSearchDialog.tsx`, 1 s after the last keystroke, queries of 2+ characters; length only, never the text |
| `download_click` | `platform`, `location` | Wired: the Google Play link on the Android beta page (`android`, `android_beta`) |

Event and parameter names are lowercase snake_case.
Never send a query text, an email address or any user input as a parameter.

## UTM convention

Tag every link we place outside the site that points at threadbase.sh.
All values are lowercase, with hyphens inside a value and no spaces.

| Parameter | Rule | Examples |
|---|---|---|
| `utm_source` | The site or platform that sends the visit | `github`, `x`, `hackernews`, `reddit`, `newsletter` |
| `utm_medium` | The kind of placement | `social`, `referral`, `email`, `post`, `readme` |
| `utm_campaign` | The initiative, as `<yyyy>-<mm>-<slug>` | `2026-12-beta-launch` |
| `utm_content` | Optional: tells two links in one placement apart | `header-link`, `footer-link` |

Do not tag links inside the site, since a UTM there overwrites the visit's real source.
