# Changelog — checkin-native (mobile app)

One file for all changes. Each date has its own section, **oldest at the top, newest at the bottom**.
Use it to answer "did anything change around the time this bug started?".

This folder has no git history (`checkin-native` is not a git repository), so entries are based on file dates and on
backend changes that affect the app. If the app moves into git, add the commit hash to each entry.

**How to add a new entry:** scroll to the bottom, add a `## YYYY-MM-DD` heading, write what changed in the app (files
touched), any backend change that changes the app's behaviour, and which `DOCUMENTATION.md` sections you updated.
Never paste secrets (`.env` values, `google-services.json` contents, real backend URLs) here.

---

## 2026-11-25

- First full `DOCUMENTATION.md`.

## 2026-11-26

- Docs: detailed per-screen reference added (§ 17.1, § 17.2), folder notes (`AGENTS.md`, `CLAUDE.md`, `.claude/`).
- No app code changes.

## 2026-11-28

**App code:** no changes (the only file changed after 25 Nov is `DOCUMENTATION.md`).

**Backend changes of 26 Nov that change what the app sees** (details: `../org-check-in/changelog/CHANGELOG.md`, 2026-11-26):

| Backend change | Effect in the app | Where in the app |
|---|---|---|
| Per-employee request limits (leave 10 / h, overtime 10 / h, permission 15 / h) | Too many submits → **429 "Too many requests in a short time. Please wait a few minutes and try again."** in the request sheet's error dialog | `screens/requests/*Sheet.tsx` (server message via `getErrorMessage`) |
| Wrong PIN at login or check-in is recorded (`PinFailure`) | No visible change. After 5 wrong PINs in 30 min the admin gets a "Repeated wrong PIN attempts" alert | `LoginScreen`, `CheckInOutScreen` |
| New `POST /api/mobile/me/date-of-birth` | Not used by the app (web My Page only) | — |
| `me/overtime` also accepts the web session | No change for the app (still sends its bearer token) | — |

**Docs sections updated:** header ("Last updated", link to this file), § 4 (changelog folder), § 19 (new 429 limits,
unused `me/date-of-birth`), § 25 (troubleshooting rows), § 26 (date of birth is web-only).

## 2026-11-30 → 2026-12-03

**App code:** no changes (no file in `checkin-native` changed after 29 Nov).

**Backend changes that change what the app sees** (details: `../org-check-in/changelog/CHANGELOG.md`, 2026-11-30 to 2026-12-03):

| Date | Backend change | Effect in the app | Where in the app |
|---|---|---|---|
| 30 Nov (`5a8efe1`) | OFFICE employee leaving the office (3 pings outside, no permission) is **checked out automatically**; `/api/kiosk/location` → `{ tracking: false, reason: "LEFT_AREA" }` | Tracking stops; **no in-app message** (reason ignored), only the push "You were checked out". No "Check in again" in the app | `src/services/locationTracking.ts` (`if (!result.tracking)`) |
| 30 Nov (`5a8efe1`) | Grace outside the area 10 → 5 min | Warning pushes say 5 minutes | push only |
| 30 Nov (`5a8efe1`) | Kiosk-scan accuracy tolerance 300 → 100 m | None — the app doesn't send `accuracy` | — |
| 30 Nov (`5a8efe1`) | `GET /api/mobile/me` adds `needsDateOfBirth` | Not used | — |
| 30 Nov (`8352a1f`) | Cancelling an approved leave alerts the admin | None visible on the phone | Requests → cancel leave |
| 1–3 Dec | Browser binding, names/emails tidy-up, My Page calendar, tab titles, tab security | Web only. Names may now show in Title Case once the backend script is run | — |

**Docs sections updated:** header, § 19 (new block for 30 Nov – 3 Dec), § 25 (2 rows: automatic check-out, 5-minute
warning), § 26 (`LEFT_AREA` ignored).
