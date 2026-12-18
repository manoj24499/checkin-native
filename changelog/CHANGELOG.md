# Changelog — checkin-native (mobile app)

One file for all changes. Each date has its own section, **oldest at the top, newest at the bottom**.
Use it to answer "did anything change around the time this bug started?".

Until 3 Dec this folder had no git history here, so the entries up to then were based on file dates. It is now a git
repository (`main`); from 4 Dec entries list commit hashes. Entries also cover backend changes that affect the app.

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

> **Correction (added 4 Dec):** "App code: no changes" above was wrong. The app commit below (1 Dec) was not in this
> folder when the entry was written. The rows saying the app has no "Check in again" and doesn't use `needsDateOfBirth`
> were wrong from 1 Dec, and "`LEFT_AREA` ignored" stopped being true on 4 Dec (see 2026-12-04).

### 2026-12-01 — app commit (inside the range above)

| Time (IST) | Commit | Author | Message |
|---|---|---|---|
| 13:31 | `4e24e92` | manoj24499 | app birthday date added and multiple checkins (merged by `7e8a2c6`, 13:32) |

- **Date of birth screen** (`src/screens/auth/DateOfBirthScreen.tsx`, `hooks/useSaveDateOfBirth.ts`): blocking "When's your
  birthday?" shown by `RootNavigator` while `user.needsDateOfBirth` (after the face gate). Sends
  `POST /api/mobile/me/date-of-birth` once, then refreshes the profile.
- **"Check in again"** (RESUME): when `/api/kiosk/status` says `canResume`, Dashboard's main button reads "Check in again"
  and `CheckInOutScreen` shows the check-in form (title "Check in again") sending `action: "RESUME"`
  (`ResumeScanRequest` in `types/attendance.ts`). Live only — offline shows "Connection needed".
- Files: `RootNavigator.tsx`, `CheckInOutScreen.tsx`, `DashboardScreen.tsx`, `PresenceCard.tsx` (`primaryLabel`),
  `useCheckInOut.ts`, `attendance.service.ts`, `employee.service.ts`, `endpoints.ts`, `types/attendance.ts`, `types/employee.ts`.
- Docs: § 8, § 11, § 17, § 18, § 19, § 26.

## 2026-12-03 (late)

| Time (IST) | Commit | Author | Message |
|---|---|---|---|
| 16:05 | `f79930b` | sakthi5 | Docs updated |
| 16:06 | `4c47ca4` | manoj24499 | work profile added |

- `4c47ca4` added a blocking **`WorkProfileScreen`** ("Where do you work?") asking the employee for department and role
  (`useSaveWorkProfile`, `POST /api/mobile/me/work-profile`, shown while `needsWorkProfile`). **Removed the next day**
  (`496922d`) — the role is now set by the admin only.

## 2026-12-04

| Time (IST) | Commit | Author | Message |
|---|---|---|---|
| 13:00 | `0978869` | manoj24499 | added upcoming bday, cancel button for requests |
| 13:07 | `496922d` | manoj24499 | dept and role admin can only set |
| 16:57 | `8d18e45` | manoj24499 | department removed and other UI changed |
| 18:08 | `570a1c1` | manoj24499 | location error fix |

**App changes:**
- **Upcoming birthdays** card on Home (`BirthdaysCard.tsx`, `useBirthdays`, `GET /api/mobile/me/birthdays`): 3 people,
  then **2** in `8d18e45`. Day and month only.
- **Automatic check-out explained:** `locationTracking.ts` now stores `reason: "LEFT_AREA"` as `sessionEndedReason`
  (persisted in `attendanceSessionStore`, cleared on the next check-in); Home shows `AutoCheckoutNotice` "Checked out
  automatically" with Dismiss and refetches the status. Text changed in `8d18e45` to "…away from the office area for
  20 minutes…".
- **Cancel buttons** in Requests: "Cancel leave" for approved leave not entered by the admin, until its first day;
  "Cancel permission" (pending, or scheduled and not started) → `DELETE /api/mobile/me/timed-permission/:id`;
  "Cancel overtime" (active, not rejected) → `DELETE /api/mobile/me/overtime/:id` (`useCancelRequests.ts`).
  New `markedByAdmin` on leave requests.
- **Role:** `WorkProfileScreen` and `useSaveWorkProfile` removed (`496922d`). Home and Profile show the role under the
  name, read-only — first "role · department", then **role only** (`8d18e45`, `department` removed from the type).
- `8d18e45` also: Home's RANGE reading re-read every 45 s while a session is open and on return to the app
  (`useGeofence(target, pollMs)`); HYBRID stat box labelled "Now at"; fingerprint PIN re-checked when the CheckIn tab
  gets focus or the app returns, and saved after a PIN verified locally (offline); check-in screen layout (kicker on its
  own line, bigger pin with smaller pulse, two-row photo card, "Retake photo"); Leave balance and chart card spacing;
  fingerprint toggle text "Use your fingerprint instead of typing your PIN."; `.eas-build.log` updated.
- **"Location tracking couldn't start" fix** (`570a1c1`): on some Android phones the permission check says
  "granted" while the setting is really "Allow only while using the app", so tracking failed to start and the app
  kept saying everything was fine. Now a failed start is remembered (`markTrackingStartFailed()` in
  `trackingReadiness.ts`, in memory only), and while it is set "Allow all the time" counts as missing:
  - Home opens the tracking fix sheet straight away (`useTrackingFixStore().show()`).
  - The fix button goes straight to the phone's Settings instead of asking for permission again (no prompt would
    appear anyway).
  - Back from Settings, `TrackingReadinessSheet` tries to start tracking for the open session; only a real start
    clears the flag (`clearTrackingStartFailed()`).
  - New error text: 'Location tracking couldn't start. Set this app's location permission to "Allow all the time"
    in your phone settings, then tap Fix now.'

**Backend changes that change what the app sees** (details: `../org-check-in/changelog/CHANGELOG.md`, 2026-12-03 / 2026-12-04):

| Backend change | Effect in the app | Where in the app |
|---|---|---|
| OFFICE auto check-out only after **20 min continuously outside** (was 3 readings) | Fewer surprise check-outs; notice and push say 20 minutes | `AutoCheckoutNotice.tsx` (hard-coded "20 minutes") |
| `GET /api/mobile/me` sends `jobTitle` (admin-only); `department` / work-profile route removed | Role line on Home and Profile | `DashboardScreen.tsx`, `ProfileScreen.tsx` |
| **Data update (4 Dec):** 30 employees got their job titles from the admin's role list | Their role now shows under their name | — |
| New `GET /api/mobile/me/birthdays`; `leave-requests` sends `markedByAdmin` | Birthdays card; cancel rule for approved leave | `BirthdaysCard.tsx`, `RequestsScreen.tsx` |
| "Check in again" also on the web kiosk | Same `canResume` rule as the app | — |

**Docs sections updated:** header (and correction of "no app code changes since 25 Nov"), § 8, § 11, § 17, § 17.1
(Dashboard), § 17.2 (Profile, Requests), § 18, § 19 (corrections + new 3–4 Dec block), § 20, § 24, § 25, § 26;
for `570a1c1`: header, § 12, § 25, § 26. No backend changes after `315fb3c`.

## 2026-12-12

- (uncommitted) — **Meetings need admin approval and count as worked hours** (backend: `../org-check-in/changelog/CHANGELOG.md`, 2026-12-12).
  - **Add a meeting sheet** (`MeetingSheet.tsx`):
    - Day chips now run from 7 days back to 6 days ahead, and the row opens scrolled to Today.
    - New wording: no check-in needed, and a meeting after midnight (up to 6 AM) counts on the day before.
    - A hint says which day the time will count on. The button reads "Send for approval".
    - The 6 AM to 6 AM slot picker already matched the 6 AM rule, so the times sent are unchanged.
  - **Meeting list** (`RequestsScreen.tsx`):
    - The badge shows Pending, Approved or Declined.
    - A "Will count on" / "Counted on" line shows the day.
    - Cancel is offered when the server says `canCancel`.
    - Servers older than 12 Dec still show Added / Done.
  - `Meeting` type: optional `status`, `workDay`, `canCancel` (`src/types/attendance.ts`).
  - **Approved meeting hours in the app's own hours screens.**
    - `groupAttendanceByDay(records, meetings)` adds each approved meeting's `creditMs` to its work day. A day
      with only a meeting gets its own row.
    - A day still checked in counts live; the weekly chart adds the meeting time to today's live figure.
    - History: month total, the calendar dot, a "Meeting" status and an "Approved meetings" list in the day card.
    - Home: weekly chart and Today's worked total. Recent rows show "Meeting" for a meeting-only day.
    - Data comes from `GET /api/mobile/me/meetings?days=N` (new `useMeetingCredits`: 400 days for History,
      14 for Home).
    - Files: `src/utils/attendanceGrouping.ts`, `src/hooks/useMeetings.ts`, `src/hooks/index.ts`,
      `src/screens/history/AttendanceHistoryScreen.tsx`, `src/screens/dashboard/DashboardScreen.tsx`,
      `src/components/dashboard/WeeklyHoursChart.tsx`, `src/components/attendance/DayHistoryRow.tsx`.

## 2026-12-15

- **History month hours in hours and minutes.** The History screen's "Hours" stat was rounded to whole hours
  ("177h"); it now shows "176h 30m" like every other duration in the app (day rows, Home, weekly chart, day
  detail already used "8h 50m"). File: `src/screens/history/AttendanceHistoryScreen.tsx`.

## 2026-12-16

- **"I'm back" on a running permission.** Home's "Timed permission" row shows an **I'm back** button while an
  approved permission is pausing work. It sends the current position to
  `POST /api/mobile/me/timed-permission/{id}/end`, which ends the pause now if the employee is in their work area;
  the server's message is shown otherwise. A permission ended early shows "· back at 4:30 PM".
  Files: `src/components/dashboard/PermissionStatusCard.tsx`, `src/hooks/useCancelRequests.ts` (`useEndTimedPermission`),
  `src/hooks/index.ts`, `src/api/endpoints.ts`, `src/api/services/attendance.service.ts`, `src/types/attendance.ts`.
- **"I'm back" after the permission's end too.** The button now stays after the end time while work is still
  paused: within 15 minutes of the end it counts from the end time, later from the tap. File:
  `src/components/dashboard/PermissionStatusCard.tsx`.
- **Every permission pauses work; History day breakdown.**
  - The server now pauses work for every permission asked for, whatever the admin decides. "I'm back" follows the
    server's `pauseOpen`; Cancel shows until the permission starts; Home picks the permission pausing work now.
    Request sheet text updated. Files: `PermissionStatusCard.tsx`, `RequestsScreen.tsx`, `PermissionRequestSheet.tsx`,
    `DashboardScreen.tsx`, `src/types/attendance.ts`.
  - Overlapping pauses are counted once (`pausedMsWithin` in `src/utils/attendanceGrouping.ts`, same as the backend).
  - History day detail shows Worked, Permission, Outside / breaks, Meetings and Overtime separately, plus Permissions
    (times, decision) and Overtime (until, decision, reason, summary, time past shift end) lists. New
    `useDayBreakdown` (GET `/api/mobile/me/day-breakdown`); pauses carry `reason`; `DaySummary` gains
    `permissionMs`, `permissions`, `overtime`, `overtimeMs`. Files: `src/utils/attendanceGrouping.ts`,
    `src/screens/history/AttendanceHistoryScreen.tsx`, `src/hooks/useDayBreakdown.ts`, `src/hooks/index.ts`,
    `src/api/endpoints.ts`, `src/api/services/attendance.service.ts`.
- **Leave and holidays in History.** The calendar marks approved leave days with a green dot (legend "Leave"); the
  day badge reads "On leave", "Leave pending" or "Holiday"; the day detail shows "Leave · Casual / Sick / Earned"
  (half day noted) with Approved / Waiting for approval, and "Public holiday · name". Uses the existing
  `useLeaveRequests` (this year's requests) and `useHolidays`. File: `src/screens/history/AttendanceHistoryScreen.tsx`.
- **Home: outside time and permission time apart.** The hero card's "Outside today" counted permission time too.
  It now shows "Outside today" (away from the area, breaks) and "On permission today" separately, using the pause
  `reason` that `/api/kiosk/status` sends since 16 Dec (older server: all counted as outside, as before). The live
  chip, status label and caption use the open pause's own reason; the caption points to "I'm back".
  File: `src/components/dashboard/PresenceCard.tsx`.
- **History permission label.** Instead of "Not started", a permission with no paused time shows "Not started yet",
  "Not paused yet" or "Outside work time" (server `notPaused`). The server now adds missed permission pauses itself.
  Files: `src/screens/history/AttendanceHistoryScreen.tsx`, `src/types/attendance.ts`.
- **Renamed Inzivo → Trawos** ("Track Work Status"): app name in `app.json` and Android `strings.xml` /
  `settings.gradle`, the TRAWOS wordmark (`BrandLockup`, `LogoMark`), Profile footer, battery-setting hints, docs and
  comments. Not changed on purpose: Expo slug `checkin-app`, Android package `com.anonymous.checkinapp` (changing it
  makes a new app on the Play Store), Firebase project `inzivo` in `google-services.json` (it is the real project
  ID). Still to do by hand: the app icon / splash are the "Z" of Inzivo; a new build is needed for the new name.
- **New logo: the Trawos "Slant T"** (top bar + orange stem leaning under it), replacing the Inzivo "Z-gate".
  `src/components/branding/LogoMark.tsx` (bottom bar removed; same build-in animation), `BrandLockup.tsx`
  (the orange tile now shows the T instead of a tick). Images redrawn at the same sizes and positions:
  `assets/icon.png`, `favicon.png`, `splash-icon.png`, `android-icon-foreground.png`,
  `android-icon-monochrome.png` (background unchanged). Needs a new build to show on phones.

## 2026-12-17

- **New Trawos logo**, replacing the "Slant T" of 16 Dec: the T is two pairs of parallel tracks meeting in one stem,
  and the "o" is a circle split in two. The logo now spells the name, so the typed "TRAWOS" beside it and the orange
  tile (`BrandTile`) are gone. `src/components/branding/LogoMark.tsx` (full logo, `size` is now its height),
  `BrandLockup.tsx`, new `logoPaths.ts` (outlines), `src/components/ui/LoadingView.tsx`, `src/theme/typography.ts`
  (unused `wordmark` style removed), `DESIGN_KIT.md`. Images redrawn at the same sizes: `assets/icon.png`,
  `favicon.png`, `splash-icon.png`, `android-icon-foreground.png`, `android-icon-monochrome.png` (background
  unchanged). Master files: `../trawos-logo/`. Needs a new build to show the new icon and splash on phones.
