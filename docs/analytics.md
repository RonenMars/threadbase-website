# Analytics

Three tools run in production only: GA4 (`NEXT_PUBLIC_GA_ID`, default `G-15SJYCF7JM`), Vercel Web Analytics and Vercel Speed Insights.
`components/Analytics.tsx` mounts them in each root layout (`app/[locale]/layout.tsx`, `app/docs/layout.tsx`).
`app/not-found.tsx` and `app/[locale]/global-error.tsx` do not load them.
There is no Google Tag Manager and no consent banner.

## Events

Send events with `track()` from `lib/analytics.ts`.
It is typed against `AnalyticsEvents` and does nothing outside production.
Add a new event to that type first, then to this table.

| Event | Parameters | Status |
|---|---|---|
| `cta_click` | `cta`, `location` | Wired: hero primary, final CTA |
| `waitlist_signup` | `location` | Wired: newsletter form, on a successful subscribe |
| `language_switch` | `from`, `to` | Wired: both language switcher variants |
| `install_command_copy` | `command` | Not wired: the QuickStart commands have no copy button |
| `docs_search` | `query_length` | Not wired: Fumadocs owns the search dialog |
| `download_click` | `platform`, `location` | Not wired: no direct download links yet |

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
