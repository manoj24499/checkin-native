# Inzivo Check-In — Mobile App (checkin-native) — Full Documentation

> Purpose of this file: anyone opening this folder should be able to understand **what the app does, what
> technology it uses, how each part works, and where to look when something breaks**.
>
> Last updated: 4 Dec 2026 (covers app commits up to `570a1c1`, 4 Dec 2026: date of birth screen and "Check in again" (1 Dec),
> upcoming birthdays, automatic check-out notice, cancel buttons, role line, "tracking couldn't start" fix (4 Dec); and the backend changes of 26 Nov – 4 Dec, see § 19).
> Correction: the 28 Nov and 3 Dec updates said "no app code changes since 25 Nov". That was wrong: commit `4e24e92`
> (1 Dec) had not been pulled into this folder when they were written. Read [§ 1 – Note on older docs](#1-note-on-older-docs) first.
> **What changed and when:** see [`changelog/CHANGELOG.md`](changelog/CHANGELOG.md) — one file, a section per date, newest at the bottom. Backend history: [`../org-check-in/changelog/CHANGELOG.md`](../org-check-in/changelog/CHANGELOG.md).

---

## Table of contents

1. [Note on older docs](#1-note-on-older-docs)
2. [What this app is](#2-what-this-app-is)
3. [Tech stack (everything we use)](#3-tech-stack-everything-we-use)
4. [Folder structure](#4-folder-structure)
5. [Setup, running and building](#5-setup-running-and-building)
6. [Configuration files explained](#6-configuration-files-explained)
7. [App start-up sequence](#7-app-start-up-sequence)
8. [Navigation map (all screens)](#8-navigation-map-all-screens)
9. [Authentication and session](#9-authentication-and-session)
10. [Work modes (OFFICE / WFH / FIELD / HYBRID)](#10-work-modes-office--wfh--field--hybrid)
11. [Check-in / check-out flow](#11-check-in--check-out-flow)
12. [Live location tracking (background)](#12-live-location-tracking-background)
13. [Offline mode (queues)](#13-offline-mode-queues)
14. [Biometrics / fingerprint](#14-biometrics--fingerprint)
15. [Push notifications](#15-push-notifications)
16. [Maps and turn-by-turn navigation](#16-maps-and-turn-by-turn-navigation)
17. [Screens reference](#17-screens-reference)
18. [Hooks reference](#18-hooks-reference)
19. [API services and backend endpoints](#19-api-services-and-backend-endpoints)
20. [State stores (Zustand) and local storage keys](#20-state-stores-zustand-and-local-storage-keys)
21. [Components](#21-components)
22. [Types, utils and theme](#22-types-utils-and-theme)
23. [Android native project](#23-android-native-project)
24. [Important constants (timers, limits)](#24-important-constants-timers-limits)
25. [Troubleshooting — where to find the issue](#25-troubleshooting--where-to-find-the-issue)
26. [Known quirks and things to watch](#26-known-quirks-and-things-to-watch)

---

## 1. Note on older docs

| File | Status |
|---|---|
| `README.md` | **Partly outdated.** It says offline sync is "not wired", push token isn't stored, maps unused, mentions `HoldToConfirmRing` / `PinKeypad` and Expo SDK 57. The code now has full offline queues, push-token registration, Leaflet maps, `SlideToConfirmTrack`, and runs **Expo SDK 54**. Trust this file and the code over README. |
| `DESIGN_KIT.md` | Current. UI design tokens and component rules ("Inzivo Redesign 2"). Read it before changing any UI. |
| `AGENTS.md` / `CLAUDE.md` | Instructions for AI assistants. Note: it links Expo **v57** docs but `package.json` uses **expo 54.0.36** — use the SDK 54 docs (`https://docs.expo.dev/versions/v54.0.0/`) for API questions. |
| `.eas-build.log`, `.metro.log` | Old log outputs from an EAS build and Metro start. Not used by the app. |

---

## 2. What this app is

- **Name:** Inzivo (Expo slug `checkin-app`, Android package `com.anonymous.checkinapp`, EAS owner `zoriah07`).
- **Who uses it:** employees (not admins).
- **What it does:**
  - Check in / check out with **PIN + selfie photo + GPS geofence** (or fingerprint-released PIN).
  - Shares **live location** in the background while checked in (admin sees it on the web dashboard).
  - Works **offline** (check-ins and field visits are queued and sent later, if the organization allows it).
  - Leave requests, timed permissions, overtime requests, meetings.
  - Attendance history calendar, late arrivals, notifications.
  - **Field** employees: assigned places for the day, turn-by-turn navigation, visit logging, odometer, travel reimbursement.
  - **Hybrid** employees: office / home / transit segments.
  - Face enrollment, biometric app lock, change/reset PIN, report an issue to admin.
- **Backend:** a separate **Next.js** project (the check-in web app). This app holds **no business rules of its own** —
  the server validates geofence, PIN, one check-in per day, etc. The app only mirrors some checks for instant UI feedback.
  Backend routes used are `/api/mobile/**` (bearer-token session) and `/api/kiosk/**` (same endpoints the physical kiosk uses).
  The backend is the sibling folder **`..\org-check-in`** (Next.js + Prisma; mobile routes in `app/api/mobile/`,
  kiosk routes in `app/api/kiosk/`). Check there for server-side errors — full backend docs, including every
  error code the server returns: [`../org-check-in/DOCUMENTATION.md`](../org-check-in/DOCUMENTATION.md).

---

## 3. Tech stack (everything we use)

### Core
| Package | Version | Used for |
|---|---|---|
| `expo` | 54.0.36 | App framework / SDK |
| `react-native` | 0.81.5 | Native UI (New Architecture on, Hermes on) |
| `react` | 19.1.0 | UI library |
| `typescript` | ~5.9.2 | Language (strict mode) |
| `expo-dev-client` | ~6.0 | Custom dev build (needed for background location, biometrics, push) |

### Navigation & state & data
| Package | Used for |
|---|---|
| `@react-navigation/native`, `native-stack`, `bottom-tabs` (v7) | Screens, stacks, bottom tabs |
| `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation native support |
| `@tanstack/react-query` (v5) | All server data fetching / caching / polling |
| `axios` | HTTP client (`src/api/client.ts`) |
| `zustand` (v5) | Local app state stores (`src/store/`) |
| `react-hook-form` | Forms |
| `@react-native-async-storage/async-storage` | Non-secret persistent storage (queues, settings, caches) |
| `expo-secure-store` | Secrets: tokens, PINs (Android Keystore / iOS Keychain) |
| `@react-native-community/netinfo` | Online/offline detection |

### Device features
| Package | Used for |
|---|---|
| `expo-location` | GPS, geofence, background location |
| `expo-task-manager` | Background location task `checkin-location-tracking` |
| `expo-camera` | Check-in selfie, visit photos |
| `expo-image-picker`, `expo-image-manipulator` | Gallery pick, photo resize/compress |
| `expo-local-authentication` | Fingerprint / Face ID |
| `expo-notifications` | Push notifications (Expo push via Firebase FCM on Android) |
| `expo-battery`, `expo-intent-launcher` | Battery optimisation check + open Android settings |
| `expo-speech` | Spoken turn-by-turn directions (en-IN) |
| `expo-keep-awake` | Keep screen on during navigation |
| `expo-device`, `expo-application`, `expo-constants` | Device/app info sent as headers |
| `react-native-webview` | Leaflet maps (OpenStreetMap tiles) |
| `react-native-maps` | Installed but **not used** (would need a Google Maps key) |

### UI
| Package | Used for |
|---|---|
| `react-native-svg` | Icons, gauges, rings |
| `expo-linear-gradient`, `expo-blur` | Gradients / glass effects |
| `@expo-google-fonts/inter`, `@expo-google-fonts/space-grotesk`, `expo-font` | Fonts |
| `expo-status-bar` | Status bar |

### Build tooling
- `babel-preset-expo` + `babel-plugin-module-resolver` → `@/` alias = `./src`.
- **EAS Build** (`eas.json`) for APK/AAB builds; credentials are stored remotely on Expo servers.
- Firebase `google-services.json` for Android push.

---

## 4. Folder structure

```
checkin-native/
├─ App.tsx                 Root component: fonts, auth bootstrap, tracking reconcile, providers
├─ index.ts                Entry: gesture-handler import, registers background location task, registers App
├─ app.json                Expo config (name, package, permissions, plugins, EAS projectId)
├─ eas.json                EAS build profiles (development / preview / production)
├─ babel.config.js         "@" alias → src
├─ tsconfig.json           strict TS + "@/*" path
├─ .env / .env.example     EXPO_PUBLIC_API_URL (backend URL)
├─ google-services.json    Firebase config (Android push)
├─ DESIGN_KIT.md           UI design system rules
├─ changelog/CHANGELOG.md  All changes in one file, a section per date (newest at the bottom) — check it first when something "suddenly" broke
├─ AGENTS.md / CLAUDE.md   Notes for AI coding tools only (CLAUDE.md just includes AGENTS.md). Not used by the app
├─ .claude/settings.json   Claude Code setting: enables the official "expo" plugin. Not used by the app
├─ android/                Generated native Android project (expo prebuild) — git-ignored
├─ assets/                 App icon, splash, adaptive icons, favicon
└─ src/
   ├─ api/
   │  ├─ client.ts         axios instance, auth header, 401 refresh, server time anchor
   │  ├─ endpoints.ts      ALL backend URL paths in one place
   │  └─ services/         One file per domain (auth, employee, attendance, location, field, leave, …)
   ├─ components/
   │  ├─ ui/               Design-system primitives (Button, Card, Pill, BottomSheet, Icon, …)
   │  ├─ dashboard/        Home screen cards (PresenceCard, HybridSegmentCard, FieldVisitCard, …)
   │  ├─ checkin/          PinBoxInput, SlideToConfirmTrack, TimeSlotPicker
   │  ├─ camera/           PhotoCaptureView
   │  ├─ attendance/       DayHistoryRow, DistancePill
   │  ├─ leave/            DayChipPicker
   │  ├─ branding/         LogoMark, BrandLockup
   │  └─ ErrorBoundary.tsx Catches render crashes
   ├─ config/
   │  ├─ env.ts            Reads EXPO_PUBLIC_API_URL (throws if missing)
   │  └─ reactQueryLiveSync.ts  Refetch on app foreground / reconnect
   ├─ hooks/               React Query hooks + geofence/biometric/sync hooks
   ├─ navigation/          RootNavigator, AuthNavigator, AppTabs, stacks, types
   ├─ providers/           AppProviders (QueryClient, SafeArea, Navigation, Gesture root)
   ├─ screens/             One folder per feature (auth, checkin, dashboard, history, map, navigation,
   │                       notifications, places, profile, reimbursement, requests)
   ├─ services/            Non-React logic: locationTracking, offlineQueue, visitQueue, biometrics,
   │                       notifications, pinVerifier, savedPin, trackingTokens, trackingReadiness
   ├─ store/               Zustand stores
   ├─ theme/               colors, spacing, typography, effects
   ├─ types/               TypeScript types matching backend contracts
   └─ utils/               geo math, errors, secure storage, sha256, grouping, navigation helpers
```

---

## 5. Setup, running and building

### Prerequisites
- Node.js (LTS) + npm
- Android Studio + Android SDK (for `expo run:android`) / Xcode for iOS
- An Expo account with access to project `zoriah07/checkin-app` (for EAS builds)
- The backend (Next.js) running locally or a deployed URL

### First-time setup
```powershell
cd C:\checkin-web-native-backend\checkin-native
```
```powershell
Copy-Item .env.example .env
```
Edit `.env` and set `EXPO_PUBLIC_API_URL`:
- Physical phone on same Wi-Fi: `http://<your-PC-LAN-IP>:3000`
- Android emulator: `http://10.0.2.2:3000`
- iOS simulator: `http://localhost:3000`
- ngrok tunnel URL (changes on every ngrok restart unless a reserved domain)
- Production: the deployed Vercel backend URL (only when you deliberately test production)

Optional: `EXPO_PUBLIC_DEFAULT_ORG_CODE` pre-fills the organization code on the Login screen.

```powershell
npm install
```

### Run (development)
| Command | What it does |
|---|---|
| `npm run start` | `expo start` — Metro bundler (use with an installed dev-client build) |
| `npm run android` | `expo run:android` — builds native Android app & installs on device/emulator |
| `npm run ios` | `expo run:ios` |
| `npm run web` | Web (not a supported target; many native features missing) |

> **Expo Go is not enough.** Background location, foreground service, biometrics and push need the dev-client
> build (`npm run android` or an EAS `development` build).

> **Changing `.env` requires restarting Metro** (`EXPO_PUBLIC_*` values are inlined at bundle time). For a
> standalone APK, the value is baked in at build time — rebuild after changing it.

### Build with EAS (`eas.json`)
| Profile | Output | Notes |
|---|---|---|
| `development` | APK with dev client, internal distribution | For developers |
| `preview` | APK, internal distribution, auto-increment version | For testers |
| `production` | Store build (AAB), auto-increment | `appVersionSource: remote` |

```powershell
npx eas build -p android --profile preview
```
Build logs: printed link `https://expo.dev/accounts/zoriah07/projects/checkin-app/builds/<id>`.

### Type-check
```powershell
npx tsc --noEmit
```
(No lint or test scripts are configured in `package.json`.)

---

## 6. Configuration files explained

| File | Key contents |
|---|---|
| `app.json` | Name **Inzivo**; portrait; light UI; splash `#0A0A0A`; Android package `com.anonymous.checkinapp`; iOS `UIBackgroundModes: location, fetch`; Android permissions (fine/coarse/background location, foreground service (location), camera, record audio, biometric, fingerprint, ignore battery optimizations); plugins: secure-store, location (background + foreground service enabled), camera, image-picker, local-authentication, notifications, build-properties (`usesCleartextTraffic: true` → allows `http://` backends), font; `extra.eas.projectId`. |
| `eas.json` | Build profiles (above). |
| `.env` | `EXPO_PUBLIC_API_URL` (required — app throws at start if missing), `EXPO_PUBLIC_DEFAULT_ORG_CODE` (optional). `.env` is git-ignored. |
| `google-services.json` | Firebase project for Android push (FCM). Must match the package name. |
| `babel.config.js` / `tsconfig.json` | `@/x` → `src/x`. |
| `.gitignore` | Ignores `node_modules`, `.expo`, `/android`, `/ios`, `.env`, keystores. **The `android/` folder is generated** (`expo prebuild` / `expo run:android`) — native changes should go into `app.json` plugins, not hand edits, or they'll be lost on regeneration. |

---

## 7. App start-up sequence

1. **`index.ts`**
   - imports `react-native-gesture-handler` first (required).
   - imports `src/services/locationTracking` → this **defines the background task** at JS start, so it works even
     when Android/iOS wakes the app headlessly for a location update.
   - `registerRootComponent(App)`.
2. **`App.tsx`**
   - Loads fonts (Inter + Space Grotesk). Shows `LoadingView` until loaded.
   - Calls `authStore.bootstrap()` (restore session from SecureStore).
   - Calls `reconcileLocationTrackingOnStartup()` and again every time the app returns to foreground
     (**debounced 8 s** to avoid an Android MIUI/HyperOS flicker loop).
   - Renders `ErrorBoundary` → `AppProviders` → `RootNavigator`.
3. **`AppProviders`** — `GestureHandlerRootView`, `SafeAreaProvider`, React Query `QueryClient`
   (retry 1, staleTime 30 s), `NavigationContainer`, plus two app-lifetime hooks:
   - `useReactQueryLiveSync` — refetch on foreground / reconnect; flushes pending location samples on reconnect.
   - `useOfflineQueueSync` — sends offline check-ins and field visits.
4. **`RootNavigator`** decides what to show (see next section).

---

## 8. Navigation map (all screens)

```
RootNavigator
├─ status "bootstrapping" → LoadingView "Signing you in…"
├─ not signed in → AuthNavigator (stack)
│    Welcome → Login | ResetPin | SetupPin
│    (Login with temp PIN → SetupPin;  SetupPin/ResetPin → back to Login pre-filled)
├─ signed in, EMPLOYEE without face enrolled (and not exempt) → FaceEnrollmentScreen (blocking)
├─ signed in, EMPLOYEE with needsDateOfBirth → DateOfBirthScreen (blocking, since 1 Dec; after the face gate)
└─ signed in → AppTabs  (+ TrackingReadinessSheet, + BiometricLockScreen overlay when locked)
     ├─ Dashboard (Home stack): DashboardHome, LiveMap (modal), TodaysPlaces, Navigate (modal),
     │                          Reimbursement, Notifications
     ├─ Map           → LiveMapScreen (only mounted while tab focused)
     ├─ CheckIn       → CheckInOutScreen (centre orange button)
     ├─ Requests      → RequestsScreen (Leave / Permission / Overtime / Meeting segments)
     └─ Profile stack: ProfileHome, ChangePin, History, ReportIssue
```
Files: `src/navigation/*.tsx`, param types in `src/navigation/types.ts`.
Custom floating tab bar: `AppTabs.tsx` (`GlassTabBar`), hides when the keyboard is open and on `Navigate`.
`AppTabs` **never unmounts** once signed in (lock screen is an overlay) — this is intentional; see § 26.

---

## 9. Authentication and session

**Files:** `src/store/authStore.ts`, `src/api/client.ts`, `src/api/services/auth.service.ts`, `src/utils/secureStorage.ts`, `src/screens/auth/*`.

### Login
1. User enters **organization code + employee code + PIN** → `POST /api/mobile/login`.
2. Response: `accessToken` (short-lived, ~15 min) + `refreshToken` (~30 days) + user.
3. Tokens saved in **SecureStore** and in `authStore`. Profile fetched (`GET /api/mobile/me`) and cached in AsyncStorage
   (`checkin.cachedProfile`) so an offline cold start still knows who is signed in.
4. PIN hash saved for offline check (see § 13). Org code remembered in settings.
5. Error code `PIN_CHANGE_REQUIRED` → goes to **SetupPin** (first-time PIN with temp PIN from admin).

### Other auth flows
| Flow | Endpoints |
|---|---|
| First PIN setup | `POST /api/mobile/set-initial-pin` (60 s timeout) |
| Forgot PIN (admin gives a one-time code — not SMS) | `POST /api/mobile/pin-reset/verify` → `resetToken` → `POST /api/mobile/pin-reset/complete` |
| Change PIN | `POST /api/mobile/change-pin` — server revokes all old tokens and returns a new pair → `applyTokens()` |
| Logout | `POST /api/mobile/logout` (revoke refresh token, never throws) then local wipe |

### Token handling (`client.ts`)
- Request interceptor adds `Authorization: Bearer <accessToken>`.
- **401 on session-protected paths** (`/api/mobile/me*`, `/api/mobile/change-pin`, `/api/mobile/field-visits`,
  `/api/kiosk/status`) → one shared ("single-flight") refresh via `POST /api/mobile/refresh` → retry once.
- Logout happens **only if the server rejects the refresh**. A network error during refresh keeps the session.
- 401 from other routes (e.g. wrong PIN on `/api/kiosk/scan`) is a business error, not session expiry.
- Extra headers on every request: `X-App-Platform`, `X-App-Version`, `X-App-OS-Version`, `X-App-Device`,
  `X-App-Device-Id` (Android ID — **server binds the employee to the first phone; another phone needs admin approval**),
  `ngrok-skip-browser-warning`.
- Default timeout 15 s (scan, set-initial-pin and change-pin use 60 s).
- **Server time anchor:** every response's `Date` header is recorded; `isWallClockTrusted()` tells the offline queue
  whether the phone clock was changed.

### Bootstrap on launch
- No tokens → Login.
- Tokens + profile fetch OK → signed in.
- Network error → stays signed in with cached profile (does **not** force re-login when offline).
- Other error → logout.

### Logout clears
Location tracking, attendance session, check-in draft photo, tokens, cached profile; Profile screen also wipes the
offline queue, local PIN verifier and fingerprint PIN.

---

## 10. Work modes (OFFICE / WFH / FIELD / HYBRID)

`user.workMode` comes from the backend profile (`src/types/employee.ts`). It changes almost everything:

| Mode | Check-in choice | Geofence target | Ping interval | Extra features |
|---|---|---|---|---|
| **OFFICE** | none | Office location (`/api/kiosk/office-location`) | 2 min | — |
| **WFH** | Home / Office picker (default Home) | Home (profile home lat/lng, optional 2nd home – nearer wins) or Office | 1 min | — |
| **FIELD** ("Anywhere") | Field / Office picker (default Field) | Field = **no geofence**; Office = office | 2 min ping, GPS sample every **10 s** | Odometer km at check-in/out, assigned places, navigation, visits, reimbursement, tracking readiness check |
| **HYBRID** | none (server decides) | Office or Home (whichever applies) | 1 min | Office/Home/Transit segments, "Heading home?" pushes, transit time not counted as work |

- `checkInMode` sent to server: WFH sends `OFFICE` or nothing; FIELD sends `FIELD`/`OFFICE`; HYBRID always nothing.
- Logic: `src/hooks/useResolvedGeofenceTarget.ts`, `src/hooks/useGeofence.ts`, `src/utils/geo.ts` (Haversine).
- Segment switching: `useWorkSegment`, `useSwitchWorkSegment` → `/api/mobile/me/work-segment`;
  UI `WorkSegmentCard` (FIELD) and `HybridSegmentCard` (HYBRID).

---

## 11. Check-in / check-out flow

**Main file:** `src/screens/checkin/CheckInOutScreen.tsx` (largest screen). **Mutation:** `src/hooks/useCheckInOut.ts`.
**Endpoint:** `POST /api/kiosk/scan` — same as the physical kiosk; **the PIN in the body is the credential**.

### Steps on screen
1. Action = `CHECK_OUT` if already checked in, else `CHECK_IN` (from `useEffectiveAttendanceStatus`).
2. Day mode picker (CHECK_IN only, WFH/FIELD).
3. Geofence card — distance / in-range (UI only; server re-validates).
4. Selfie photo (`PhotoCaptureView`) — always on check-in, on check-out only if `checkOutPhotoRequired`.
5. Odometer (Field days).
6. Overtime summary text + photo (check-out with active overtime).
7. PIN entry (`PinBoxInput`) **or** fingerprint (releases saved PIN from SecureStore).
8. Slide to confirm (`SlideToConfirmTrack`, confirm at 90 %).

### Request body (`ScanRequest`)
`employeeCode, pin, action, photo (data URL), latitude, longitude, mocked, checkInMode, odometerKm,
overtimeSummary, overtimeSummaryPhoto, offline? {clientId, capturedAt, timeVerified}`.
Header `X-Client-Action: SLIDE_TO_CONFIRM` (or `OFFLINE_SYNC` from the queue).

### On success (`useCheckInOut`)
- Saves PIN hash (offline verifier).
- CHECK_IN: saves `trackingToken` (returned once) → starts background tracking (if "Live location" setting on) →
  registers push token.
- CHECK_OUT: stops tracking.
- Invalidates `attendance-status` and `attendance-history` queries.

### Special cases
- Approved **leave today** → "You're on leave today" instead of form (check-out still allowed).
- **Mock GPS** (`position.mocked`, Android) → blocked in app and rejected by server.
- **409 "already checked in/out"** → refreshes status and goes to Dashboard.
- **Network error** while online → saved to the offline queue (if org enabled offline).
- Fingerprint PIN rejected by server → saved PIN is cleared; user types PIN again.
- **Fingerprint PIN (since 4 Dec, `8d18e45`):** whether a saved PIN exists is re-checked whenever the CheckIn tab gets focus
  or the app comes back to the foreground (before, only on first mount, so a newly saved PIN appeared only after a restart).
  A PIN that matches the local verifier is also saved for fingerprint use, so an offline check-in doesn't leave the next
  one without the fingerprint option.
- **"Check in again" (since 1 Dec, `4e24e92`):** when today's check-in and check-out both exist and `/api/kiosk/status`
  says `canResume: true`, the Dashboard button reads "Check in again" and CheckInOutScreen shows the normal check-in form
  (title "Check in again") instead of "all done". It sends the same body with `action: "RESUME"` (`ResumeScanRequest`);
  the server reopens the day and records the time away as a break. **Live only:** offline (or with queued items) →
  "Connection needed — Checking in again needs an internet connection…"; a network error is not saved to the offline queue.
  Older servers that don't send `canResume` read as "no".
- Errors shown in `IssueDialog` using the server's `{error}` message.

---

## 12. Live location tracking (background)

**File:** `src/services/locationTracking.ts` (most important file for "admin sees employee offline" issues).

- Background task name: **`checkin-location-tracking`** (`expo-task-manager`), registered in `index.ts`.
- Started after check-in via `startLocationTracking(attendanceId, checkedInAt)`, stopped on check-out/logout.
- Uses `Location.Accuracy.High`, Android **foreground service** notification
  "Attendance tracking is on".
- Each ping: `POST /api/kiosk/location` with `{attendanceId, latitude, longitude, accuracy, timestamp, trail?, backfill?}`
  and header **`X-Tracking-Token`** (per-session token from check-in, `src/services/trackingTokens.ts`, kept 3 days).
  If no token and server returns 403 → `POST /api/mobile/me/tracking-token` to recover it (max once/min).
- Server reply `{ tracking: false }` → app stops tracking (e.g. checked out from another device).
- **Intervals must stay under 3 minutes** — the admin dashboard marks "Offline" after 3 min without a ping.
- **Outbox:** every reading not confirmed by the server is kept in AsyncStorage (`checkin.trailBuffer`), max 3000
  samples / 3 days, uploaded oldest-first in batches of 120 when signal returns (`flushPendingLocations`).
  4xx (except 401/403/408/429) drops that session's samples; others retry later.
- Mocked readings are **dropped** silently.
- **Health check:** `RootNavigator` calls `checkTrackingHealth()` every 45 s → restarts the task if the OS killed it,
  else shows a `trackingWarning` on the PresenceCard.
- **Tracking readiness** (`src/services/trackingReadiness.ts` + `TrackingReadinessSheet`): checks foreground
  permission, "Allow all the time" background permission and Android battery optimisation; deep-links to settings.
  **Since 4 Dec (`570a1c1`):** if starting tracking fails, `locationTracking.ts` calls `markTrackingStartFailed()` (an
  in-memory flag). While it is set, background permission counts as missing even if Android reports "granted" (this
  happens with "Allow only while using the app"). Home opens the fix sheet, the fix button goes straight to Settings,
  and back from Settings the sheet starts tracking again for the open session. A successful start clears the flag.
  Message: 'Location tracking couldn't start. Set this app's location permission to "Allow all the time" in your
  phone settings, then tap Fix now.'
- Profile "Live location" toggle off → tracking never starts.

---

## 13. Offline mode (queues)

Only active when the organization enables it (`offlineCheckInEnabled` in `/api/kiosk/status`, cached locally).

### Check-in queue — `src/services/offlineQueue.ts` (+ `store/offlineQueueStore.ts`)
- When offline (or earlier items still pending, to keep order), the attempt is saved instead of sent.
- PIN is first checked **locally** against a salted SHA-256 hash (`src/services/pinVerifier.ts`, 5 wrong tries → locked).
  If no hash exists yet → saved as "PIN unverified", server checks later.
- Storage: metadata list `checkin.offlineQueue`; photos each in own AsyncStorage row (max 1.5 MB, Android limit ~2 MB);
  **PIN only in SecureStore** (`checkin.offlinePin.<clientId>`), deleted after send.
- Tracking runs under a temporary session id **`local-<clientId>`**; samples are buffered and remapped to the real
  attendance id once sent.
- Sync triggers (`src/hooks/useOfflineQueueSync.ts`): reconnect, app foreground, sign-in, every 60 s while pending.
- Sends in order, one at a time, with `offline.clientId` (idempotency key) and `capturedAt`.
- Server responses handled:
  - 5xx / 408 / 429 / no network → retry later.
  - 403 `OFFLINE_AUTH` → refresh session once and retry.
  - 409 "already checked in" → treated as success (links to server record).
  - 422 `OFFLINE_TOO_OLD` → failed (default max age 360 min, server can change).
  - `OFFLINE_DISABLED` → failed, offline turned off locally.
  - Check-out after a failed check-in → failed too.
- UI: `PendingSyncCard` on Home (cancel pending / dismiss failed).
- Items from another employee on the same phone are purged.

### Field-visit queue — `src/services/visitQueue.ts` (+ `store/visitQueueStore.ts`)
- Every visit ("Log a visit", "Add a location", "Log this visit") is saved locally first, then sent to
  `POST /api/mobile/field-visits` with `clientId` + `reachedAt`. Key `checkin.visitQueue`.
- Sent after the check-in queue (visits need their check-in on server first).
- UI states Saving / Failed with Retry / Remove (`useQueuedFieldVisit`).

---

## 14. Biometrics / fingerprint

- **Files:** `src/services/biometrics.ts`, `src/services/savedPin.ts`, `src/screens/auth/BiometricLockScreen.tsx`,
  `RootNavigator.tsx`, setting in `store/settingsStore.ts`.
- One Profile toggle turns on both **app unlock** and **fingerprint check-in**.
- App lock: on cold start and when the app was away ≥ 8 s. Overlay over the tabs.
- `promptBiometricAuthPatiently` retries (up to 3) when Android closes the prompt by itself.
- `disableDeviceFallback: false` — phone lock code allowed as fallback (needed for weak "Class 2" sensors).
- Fingerprint check-in: last accepted PIN stored in SecureStore (`checkin.savedPin.<code>`), released after a successful prompt.
- Diagnostic: `getLastBiometricError()` is shown small on the lock screen / Profile.

---

## 15. Push notifications

- **File:** `src/services/notifications.ts`, `src/hooks/useHybridPushHandling.ts`.
- `expo-notifications` gets an Expo push token (passes `extra.eas.projectId` explicitly) →
  `POST /api/mobile/me/push-token`. Done at check-in (best effort) and from Profile's "Shift reminders" toggle.
- Android uses Firebase (`google-services.json`); missing/incorrect FCM credentials on EAS = no push.
- Pushes used: auto-pause "left work area" warnings, shift/overtime reminders, support ticket resolved,
  HYBRID `HYBRID_DEPARTURE` / `HYBRID_TRANSIT_EXPIRED` (tap opens Home).
- **Notifications screen** has no server feed — items are built on the phone from leave, overtime, late arrivals and
  hybrid prompts (`useNotifications`), read state in `notificationStore`.

---

## 16. Maps and turn-by-turn navigation

- **Maps are Leaflet 1.9.4 + OpenStreetMap tiles inside a WebView**, loaded from the unpkg CDN. No Google Maps key.
  If the phone can't reach `unpkg.com` / OSM tile servers, maps will be blank.
- `LiveMapScreen` (`src/screens/map/`): you marker, geofence circle, field route and visits. Foreground GPS watch every 5 s,
  drops fixes worse than 30 m. Cosmetic only — server uses background pings.
- `NavigationScreen` (`src/screens/navigation/`) + `navMapHtml.ts`: field turn-by-turn.
  Route from `POST /api/mobile/me/route-plan` / `route-leg` (server uses openrouteservice; straight-line fallback offline).
  Off-route > 45 m for 3 fixes → reroute (12 s cooldown). Arrival within 40 m (2 fixes) → visit form.
  Voice via `expo-speech`. Skip place → `POST /api/mobile/me/assigned-places/{id}/skip`.
- `TodaysPlacesScreen`: admin-assigned places for today, progress, "Start navigation".

---

## 17. Screens reference

| Screen (file) | What it does | Main data |
|---|---|---|
| `auth/WelcomeScreen.tsx` | Landing page, live IST clock, buttons Sign in / Forgot PIN / Set up PIN | — |
| `auth/LoginScreen.tsx` | Org code, employee code, PIN | `/api/mobile/login`, `/api/mobile/me` |
| `auth/SetupPinScreen.tsx` | First PIN (identity → choose 6–10 digits → confirm) | `/api/mobile/set-initial-pin` |
| `auth/ResetPinScreen.tsx` | Admin one-time code → new PIN | `/api/mobile/pin-reset/*` |
| `auth/FaceEnrollmentScreen.tsx` | Mandatory selfie enrollment | `/api/mobile/me/face-enroll` |
| `auth/DateOfBirthScreen.tsx` (since 1 Dec) | Blocking "When's your birthday?" (day / month / year) until `needsDateOfBirth` is false; accepted once (later changes are the admin's); "Wrong account? Sign out" link | `POST /api/mobile/me/date-of-birth`, then `refreshProfile()` |
| `auth/BiometricLockScreen.tsx` | Lock overlay | biometrics service |
| `checkin/CheckInOutScreen.tsx` | Check in / out (see § 11) | `/api/kiosk/scan` |
| `dashboard/DashboardScreen.tsx` | Home: PresenceCard (timer, gauge, tracking status), leave/permission/overtime status, segment cards, field cards, pending sync, late notice, weekly hours, leave balance, reimbursement | many hooks |
| `history/AttendanceHistoryScreen.tsx` | Month calendar + day details (paged history) | `/api/mobile/me/attendance` |
| `map/LiveMapScreen.tsx` | Live map (Map tab and Home modal) | status, field summary |
| `navigation/NavigationScreen.tsx` | Turn-by-turn to assigned places | route-plan / route-leg |
| `places/TodaysPlacesScreen.tsx` | Today's assigned places | `/api/mobile/me/assigned-places` |
| `notifications/NotificationsScreen.tsx` | Derived notifications | local |
| `profile/ProfileScreen.tsx` | Avatar/photo, toggles (fingerprint, shift reminders, live location), logout | `/api/mobile/me/profile-photo`, `PATCH /api/mobile/me` |
| `profile/ChangePinScreen.tsx` | Change PIN | `/api/mobile/change-pin` |
| `profile/ReportIssueScreen.tsx` | Send issue + optional photo to admin | `/api/mobile/support` |
| `reimbursement/ReimbursementScreen.tsx` | FIELD monthly travel reimbursement | `/api/mobile/me/reimbursements?month=` |
| `requests/RequestsScreen.tsx` | Tabs Leave / Permission / Overtime / Meeting | see below |
| `requests/LeaveRequestSheet.tsx` | New leave (holiday-aware day count, balance check) | `/api/mobile/me/leave-requests` |
| `requests/PermissionRequestSheet.tsx` | Timed permission (HH:mm slots) | `/api/mobile/me/timed-permission` |
| `requests/OvertimeRequestSheet.tsx` | Overtime after shift end (night shift aware) | `/api/mobile/me/overtime` |
| `requests/MeetingSheet.tsx` | Meeting outside shift hours | `/api/mobile/me/meetings` |

### 17.1 Screen details — auth, check-in, dashboard, history

Every file below was read in full. All paths are under `src/screens/`. These screens show errors only as a `Banner`, field
error text, an `IssueDialog` or an `ErrorView` — there are **no `Alert.alert`, `console.log` or `console.warn` calls**, so a
silent failure leaves nothing in the Metro log either.

**Shared auth pieces (not routes)**
- `auth/AuthDecor.tsx`: decoration only (`WaveLayers`, `BreathRings`) used by Login. No logic.
- `auth/AuthField.tsx`: `AuthField` (labelled input, red border + text when `error` is set), `Caps`, `HeaderIconButton`,
  `InkHeader`, shared styles. Focus colour `#FF9A3D`.
- `auth/PinParts.tsx`: `PinDotsField` (dots over a hidden number-pad input), `PinSlots` (6–10 boxes; on the confirm step a
  wrong digit turns red), `Caret`, `PopDot`, `CheckBadge`, `Banner` (only the error tone is announced to screen readers).

**`auth/WelcomeScreen.tsx`** — route `Welcome` (first screen when signed out)
- Buttons: Sign in → `Login`, Forgot PIN? → `ResetPin`, "First time here? Set up your PIN" → `SetupPin`.
- Clock ticks every 1 s and is **hard-coded to IST (UTC+5:30)** whatever the phone's time zone (lines ~400–402, label "· IST").
- Pure animation otherwise (390×844 design stage scaled to the screen).

**`auth/LoginScreen.tsx`** — route `Login` (params `notice`, `organizationCode`, `employeeCode`)
- Calls `useAuth().login(org, employeeCode.toUpperCase(), pin)`. Org code is saved to `settingsStore.lastOrganizationCode`
  only after a successful login (default from `env.defaultOrganizationCode`).
- Button enabled when org ≠ empty, employee code ≥ 4 chars, PIN ≥ 4 digits (line 64).
- Field errors: "Organization code is required", "Employee code is required", "PIN is required", "PIN is too short".
- Server answers `code: "PIN_CHANGE_REQUIRED"` → goes to `SetupPin` with the typed PIN as `tempPin`.
  Any other error → banner with the server message or "Invalid organization code, employee code, or PIN.".
- ⚠ The hint says "6 to 10 digits" (line 223) but validation accepts 4+ (lines 64, 203).

**`auth/SetupPinScreen.tsx`** — route `SetupPin` (params `organizationCode`, `employeeCode`, `tempPin`)
- Steps: **identity** (org, employee code, temporary PIN) → **choose** (counter "n / 10 · min 6") → **confirm**.
- Rules checked on the phone (lines 102–112): 6–10 digits; not all the same digit; not a straight run of 4+
  (`0123…`/`9876…`); not equal to the temporary PIN. Confirm banner: "PINs don't match — check the red digit" / "PINs match".
- `authService.setInitialPin(...)` → on success resets to `Login` with notice "PIN set. Sign in with your new PIN.".
  Failure: server message or "Couldn't set your PIN. Please try again.".

**`auth/ResetPinScreen.tsx`** — route `ResetPin`
- Step **code**: org, employee code, admin reset code (`/^\d{4,10}$/`, "Digits only"). Hint: the admin creates it from
  Employees › Reset PIN. `authService.verifyPinResetCode` → `resetToken` + name. Error: "That reset code didn't work. Check it and try again."
- Step **pin**: "Code accepted, {name}." New PIN 6–10 digits ("PIN must be 6-10 digits"), confirm ("PINs don't match").
  `authService.completePinReset({resetToken, newPin})` → `Login` with "PIN updated. Sign in with your new PIN.".
  Error: "Couldn't set your PIN. Please try again.".
- ⚠ Only 6 boxes are drawn for the reset code, but 4–10 digits are accepted.

**`auth/FaceEnrollmentScreen.tsx`** — shown by `RootNavigator` (blocking) when the profile has face verification
not enrolled and the employee is not exempt. The screen never navigates itself; RootNavigator swaps it after `refreshProfile()`.
- Flow: Take selfie (`PhotoCaptureView`, camera permission handled there) → `useFaceEnroll().mutateAsync("data:image/jpeg;base64,…")`.
- Status chip: Checking / Rejected / Service offline / Photo taken / Ready.
- Fallback errors: "That photo was rejected. Please try again with a clear, front-facing photo." and
  "Couldn't reach the face-verification service. Please try again shortly.". "Try again with this photo" appears only
  for the service-offline case.
- Links: "An admin fixed this? Check again" (re-reads the profile) and "Not you? Log out".
- ⚠ `checkAgain` has an empty `catch {}` (lines 139–141) — a failing profile refresh shows nothing.
- ⚠ `refreshProfile()` after a successful enrollment is in the same `try` (line 151): if only the refresh fails, the user
  sees "Service offline" although the enrollment was saved. Tip toggles are decorative.

**`auth/BiometricLockScreen.tsx`** — overlay (props `onRetry`, `detail`), not a stack route
- Texts: "App locked" / "Locked" / "Unlock with Face ID / fingerprint to continue." and "Reason: {detail}".
- Hold the ring for **800 ms** (`HOLD_MS`) or press "Try again" → `onRetry` (which opens the system biometric prompt).
  This file calls no biometric API itself; see § 14 / `services/biometrics.ts`.

**`checkin/CheckInOutScreen.tsx`** — bottom tab `CheckIn`. Action = CHECK_OUT if checked in, otherwise CHECK_IN (line 310)
- Screen states, in order: saved-offline confirmation ("Pending sync") → "Checking today's status…" / `ErrorView` →
  "You're checked out" (already in and out today) → "You're on leave today" (approved leave, check-in disabled) → the form.
- Form parts and when they show:
  | Part | Shows when |
  |---|---|
  | "You're offline" banner | no connection |
  | Office / Field work picker | FIELD employee, check-in |
  | Home / Office picker | WFH employee, check-in |
  | Pause badge ("Paused — on requested permission" / "… outside your work area") | session paused |
  | Geofence panel ("Locating…", "At the office", "At home", "Not at either", "Inside range", "Outside range" …) | check-in with a geofence target |
  | Presence photo | always for check-in; check-out only if `checkOutPhotoRequired` |
  | Overtime summary + photo | check-out while overtime is active |
  | Odometer (digits and `.`, max 9 chars, ≥ 0) | FIELD employee on a field day |
  | PIN boxes / fingerprint | always |
  | Slide-to-confirm track | always; locked with "Take your photo to unlock", "Enter your PIN to unlock", "Enter the km reading to unlock", "Getting your location…", "Out of range", "Location needed to unlock" |
- Unlock rule (lines 341–349): PIN ≥ 4 digits (or a saved fingerprint PIN), photo if required, odometer if required, and
  location OK. Online: `withinRadius === true` when a geofence applies. Offline: not clearly outside, not mocked.
- Hooks: `useEffectiveAttendanceStatus`, `useTimedPermissions`, `useOvertimeStatus`, `useTodayLeave`, `useCheckInOut`,
  `useSaveOfflineAttempt`, `useResolvedGeofenceTarget`, `useGeofence`, `useHybridTargets`, `useNetInfo`.
  Stores: `checkInDraftStore` (photo), `trackingFixStore`, `settingsStore.fingerprintCheckinEnabled`, `offlineQueueStore`.
  Services: `checkTrackingReadiness`, `checkPinLocally`, `promptBiometricAuthPatiently`, fingerprint PIN helpers, `syncOfflineQueue`.
- Errors / dialogs:
  - Offline wrong PIN: "Wrong PIN" — "That PIN doesn't match. {n} tries left before you'll need to connect to the internet."; then "Too many wrong PINs" / "Connect to the internet to continue.".
  - "Couldn't save on this phone" (offline save failed).
  - Server error dialog: kicker "NO CONNECTION" / "CHECK-IN BLOCKED" / "CHECK-OUT BLOCKED", title "You're offline" / "Couldn't check in" / "Couldn't check out", body = server message.
- Special handling: network error → saved offline (if offline mode is on); **a 409 "already checked in/out" is not shown —
  the screen refreshes and jumps to the Dashboard** (lines 454–466); a fingerprint-PIN error mentioning "pin" deletes the
  saved fingerprint PIN; if this employee still has unsent offline items, a new attempt is queued even when online (line 428).
- FIELD/HYBRID check-in: if background tracking isn't ready, the fix-it sheet (`trackingFixStore.show`) opens but check-in is still allowed.
- Cancelled fingerprint prompt → silently returns, PIN boxes stay as fallback.
- ⚠ PIN hint says "Tap to enter 4–6 digits" (line 816) while the auth screens require 6–10.
- ⚠ `hasFingerprintPin(...).then` has no `.catch` (line 136). After a check-out there is no navigation, only a form reset.

**`dashboard/DashboardScreen.tsx`** — route `DashboardHome`
- Loading "Loading your status…"; error "Couldn't load today's status.". Pull-to-refresh refetches the status.
- Header: greeting + first name + bell with unread count. `PresenceCard` hero; quick actions differ for FIELD
  (Map, Places, Visit, Leave, Permission, History) and others (Map, Leave, Permission, History).
- Conditional cards: `HybridArrivalPrompt` (transit expired), `LeaveNoticeCard` (on leave, not checked in), "Today" list
  (checked in with "N min late"/"On time", check-out, permission, overtime), `WorkSegmentCard` (FIELD), `HybridSegmentCard`,
  `AssignedPlacesCard`, `FieldVisitCard`, `PendingSyncCard`, `LateNoticeCard`, `WeeklyHoursChart`, `LeaveBalanceCard`,
  `ReimbursementCard` (FIELD only).
- The attendance id comes from **history** (`useRecentAttendance(14)`), not `/api/kiosk/status` (that endpoint is PIN-less).
  While the status is stale the clock uses `provisionalCheckInAt` from history.
- Errors: "Couldn't switch your mode. Please try again.", "You're offline — this needs a connection. Try again when you're
  back online.", "Couldn't update your place. Please try again.".
- "Turn on sharing" calls `startLocationTracking(id, timestamp)`; it never throws — problems appear as `trackingWarning`
  in `PresenceCard`.
- **Since 1 Dec:** main button "Check in again" when `canResume` (§ 11).
- **Since 4 Dec:**
  - **Role line** under the name: `user.jobTitle` from `GET /api/mobile/me`, read-only (only an admin sets it; hidden when empty).
  - **`AutoCheckoutNotice`** (red card "Checked out automatically — You were away from the office area for 20 minutes
    without a permission, so you were checked out. Check in again when you are back at the office.", Dismiss) while
    `sessionEndedReason === "LEFT_AREA"` and no session is open. Setting the reason also refetches the status at once.
  - **`BirthdaysCard`** "Upcoming birthdays" at the bottom: next **2** (was 3 in `0978869`) from `GET /api/mobile/me/birthdays`,
    initials or 🎂 today, "You" for yourself, "Today" / "Tomorrow" / "In N days". Hidden when the list is empty.
  - While a session is open the RANGE reading in `PresenceCard` is refreshed every **45 s** and on return to the
    foreground (`useGeofence(target, 45_000)`; before, a single reading from when the screen opened).
  - HYBRID, checked in: the stat box is labelled **"Now at"** (Office / Home / Transit) instead of "Mode".

**`history/AttendanceHistoryScreen.tsx`** — `Profile` tab → `History` (Dashboard opens it with `navigate("Profile", {screen:"History"})`)
- Month calendar ("Next month" disabled on the current month), stats Days / Hours / Avg in / Outside, day pill
  In progress / Present / Upcoming / Weekend / No record, detail rows Checked in / Checked out ("Still in") / Worked
  ("Counting…") / Where / Outside.
- `useAttendanceHistory` (infinite query) — older pages load automatically when you browse back past the oldest record.
- ⚠ Saturday and Sunday are **always** shown as weekend (ignores the employee's shift days); dates use the `en-GB` locale.

**Inconsistencies found across these screens** (UI text only — the server is the real check):
| What | Where |
|---|---|
| PIN length: Login accepts 4+, hint says 6–10; Setup/Reset/Change PIN enforce 6–10; check-in hint says 4–6 and accepts 4+ | `LoginScreen.tsx:64,223`, `CheckInOutScreen.tsx:346,816` |
| Reset code: 6 boxes drawn, 4–10 digits accepted | `ResetPinScreen.tsx:133,226` |
| Errors that disappear silently | `FaceEnrollmentScreen.tsx:139-141`, `CheckInOutScreen.tsx:136, 363, 454-466` |

### 17.2 Screen details — map, navigation, places, notifications, profile, reimbursement, requests

Every file below was read in full. Same rule as § 17.1: no `console.*` calls, errors only appear on screen.

**`map/LiveMapScreen.tsx`** — Map tab, and also opened as a modal from Home (closes with `goBack`)
- Leaflet **1.9.4 from unpkg** + **OpenStreetMap tiles** (`tile.openstreetmap.org`) inside a WebView → needs internet; no API key.
- **FIELD day** (`workMode` FIELD and checked in as FIELD): map 44 % of height, geofence hidden, sheet with Distance / Stops /
  Since, "Logged locations" (queued visits show Saving… / Retry / Remove) and "Add a location" (name + site photo, back camera).
  Save needs name + photo + coordinates; otherwise "Waiting for your location before this can be saved…".
- **Other days:** sheet with "Sharing live" / "Not sharing", distance to target, ping bars ("every 2 min · only while checked in" is hard-coded text).
- Geofence target: WFH who checked in as OFFICE → office; HYBRID → current segment (HOME, TRANSIT, office).
- Location errors: "Location permission is required to show the map.", "Getting your location is taking too long. Move
  somewhere with a clearer view of the sky and try again.", "Couldn't determine your location.". Chip "Low accuracy — the dot may be off".
- Constants: refresh every **5 s** (`FOREGROUND_REFRESH_MS`), fixes worse than **30 m are dropped silently**
  (`MIN_ACCURACY_METERS`), smoothing 0.35, last-known position max 5 min, watch `High` accuracy / 5 m.
- ⚠ The whole map HTML is rebuilt on every position change → the WebView reloads about every 5 s (flicker / data use).
  Fallback centre is India (20.59, 78.96) zoom 4 when there is no fix. Two silent `catch` blocks (last-known position, watch).
  `getErrorMessage` is imported but unused.

**`navigation/NavigationScreen.tsx`** + **`navigation/navMapHtml.ts`** — route `Navigate` (from Today's places)
- Phases: `loading → navigating → arrived → done` or `error`. Screen kept awake (`useKeepAwake`); voice prompts with
  `expo-speech` (`en-IN`, rate 0.95) at **300 m and 60 m**; arrival needs **2 fixes in a row** inside range.
- Pills: "Re-routing…", "No connection: straight-line guidance", "A visit didn't save. Tap to retry", "Not checked in:
  visits can't be saved yet". "Re-centre" appears after dragging the map.
- Buttons: "Skip place" (reasons: Closed / Couldn't find it / Not needed / No time left → `assignedPlacesService.skip`) and
  "I'm here" / "Log this visit" (visit form → `useQueuedFieldVisit`).
- API: `useRoutePlanner` (route-plan), re-route via `assignedPlacesService.leg` (route-leg), cooldown **12 s**.
  Fixes worse than **60 m** ignored. Watch `BestForNavigation`, 1 s / 2 m.
- Errors: "Location permission is needed to guide you.", "Couldn't get your location. Move somewhere with a clearer view of
  the sky.", "Couldn't plan the next place.", "Couldn't start navigation", "Give the place a name.", "Tell your admin why this
  place was skipped.", "Couldn't skip this place.". Leaving with unsent visits → Alert "Visits still saving" (Stay / Leave anyway).
- `navMapHtml.ts`: static Leaflet page; app calls `window.setPosition / setRoute / setDestination / setOthers / recenter`;
  page posts `ready`, `unfollow` (user dragged), `follow` (recentred).
- ⚠ "I'm here" marks arrival without a distance check. "Re-routing…" and the offline pill sit at the same spot and can overlap.
  Re-route errors, watch errors and WebView message errors are swallowed. Any error in `submitVisit` (even a queue error)
  is shown as a location error. Done places are kept only in memory (lost if the screen remounts). `setRoute` only fits
  the map to the route before the first zoom.

**`places/TodaysPlacesScreen.tsx`** — route `TodaysPlaces`
- Progress ring "X of N visited · N left · K skipped"; nearest-first list (pending, Done "Done · time", Skipped "Skipped: reason");
  "Start navigation" / "Navigate here" → `Navigate`. Refetches on every focus and on pull-to-refresh.
- Notes: "You're not checked in. Check in with Field work before you log a visit.", "No connection, so the order is by
  straight-line distance…", "Ordered by straight-line distance.". Empty: "No places are assigned for today." /
  "Everything assigned for today is done.". Errors: `ErrorView`, "Couldn't get your location, so distances are not shown."
- ⚠ That last message is also shown when route planning (not location) failed.

**`notifications/NotificationsScreen.tsx`** — route `Notifications` (Home stack)
- **No server feed:** items are built on the phone by `useNotifications`; read/dismissed state is local (`notificationStore`).
- Filters All / Unread / Approvals / Alerts / Reminders; groups Today / Earlier; "Mark all read", "Clear all"
  (⚠ clears filtered-out items too). Opening a row marks it read.
- Row buttons go to Requests (leave/overtime tab), Profile → History, CheckIn or Home.

**`profile/ProfileScreen.tsx`** — Profile tab root
- Avatar (tap → full-screen viewer or change-photo sheet; gallery quality 0.6), name, code, email, work mode (FIELD shown as "Anywhere"), shift.
- **Since 4 Dec:** role (`jobTitle`, one line, read-only, set by the admin) under the name. Fingerprint toggle text shortened
  to "Use your fingerprint instead of typing your PIN.".
- Toggles: **Fingerprint** (disabled with "Not available on this device" if no biometrics; error "Biometric error: {msg}"),
  **Shift reminders** (registers push; errors "Notifications are turned off for this app. Enable them in your phone's
  Settings, then try again." / "Couldn't enable reminders: {reason}"), **Live location** (local setting only, no API call).
- Links: Change PIN, History, Help & report an issue. Log out (if unsent items exist → "UNSENT ITEMS" warning: they will be deleted).
- Photo errors: "You're offline" / "Couldn't update your photo"; gallery denied: "Photo library access is needed to choose a photo…".
- ⚠ A failing `employeeService.updateShiftReminders` is swallowed ("Non-fatal") → server and phone toggle can disagree.
  Logout always deletes both offline queues. Turning fingerprint off needs no confirmation.

**`profile/ChangePinScreen.tsx`** — route `ChangePin`
- Current PIN, new PIN (`/^\d{6,10}$/` "PIN must be 6-10 digits"), confirm ("PINs don't match"), strength meter
  (Too easy to guess / Okay / Strong / Very strong — **display only**, e.g. `111111` is still accepted by the form).
- `useChangePin` → `/api/mobile/change-pin`. Error fallback "Couldn't change your PIN. Please try again.". Success "PIN updated".

**`profile/ReportIssueScreen.tsx`** — route `ReportIssue`
- Category (Wrong hours / Geofence trouble / PIN reset / Something else), message **10–500 chars**, optional photo (camera or gallery).
- Sends `{message: "[Category] text", photo}` to `/api/mobile/support` (name/code come from the token, app version from the
  `X-App-Version` header added in `client.ts`). Admin sees it at `/admin/support`.
- Errors: "You're offline" / "Couldn't submit your report"; gallery denied: "Photo library access is needed to attach a photo…".

**`reimbursement/ReimbursementScreen.tsx`** — route `Reimbursement` (FIELD only)
- Month picker (current month comes from the server's `todayKey`), total in ₹ (or km + "Rate not set yet"), approved / in-review
  bar, "Today so far · estimate", day rows. Previous month stays visible (dimmed) while the next loads.
- Not FIELD: "Not available — Travel reimbursement is only for employees who work in the field.". Empty: "No field days this
  month yet". Refresh failure: "Couldn't refresh: {msg}".

**`requests/RequestsScreen.tsx`** — Requests tab (param `tab` selects leave / permission / overtime / meeting)
- Leave: yearly balances, "+ Request leave", list with "Cancel request" on pending, "Upcoming holidays · not deducted".
  Permission / Meeting: action card + list (upcoming meetings can be cancelled). Overtime: requests + "Late arrivals".
- All queries refetch on focus and pull-to-refresh. Errors: "Couldn't cancel that request.", "Couldn't cancel that meeting.".
- **Cancel buttons (since 4 Dec, `0978869`):**
  | Tab | Button | Shown when | Call |
  |---|---|---|---|
  | Leave | "Cancel request" / **"Cancel leave"** | pending, or approved, **not entered by the admin** (`markedByAdmin`) and its first day is today (IST) or later | `PATCH /api/mobile/me/leave-requests/:id` (as before) |
  | Permission | "Cancel permission" | pending, or scheduled and not started yet | `DELETE /api/mobile/me/timed-permission/:id` |
  | Overtime | "Cancel overtime" | request still active and not rejected | `DELETE /api/mobile/me/overtime/:id` |
  Permission and overtime share one busy id and one error line ("Couldn't cancel that request." or the server message). No confirmation.
- ⚠ Only the Leave tab has loading/error UI — a failed Permission/Overtime/Meeting query just looks like "Nothing here yet".
  Cancel has no confirmation. `todayKey` uses UTC (`toISOString`, line 254) → between 00:00 and 05:30 IST today's holiday is
  still listed as upcoming. Holidays are not refetched by pull-to-refresh.

**Request sheets** (opened as bottom sheets from Requests)
| Sheet | Sends | Client rules | Errors / notes |
|---|---|---|---|
| `LeaveRequestSheet.tsx` | `{type, startDate, endDate, reason?}` (YYYY-MM-DD) | Casual/Sick/Earned; both days; count > 0 and ≤ remaining balance (skipped if balances not loaded) | "Every day in this range is a public holiday — nothing to request.", "{n} days requested, but only {m} … remain…", "Couldn't submit your leave request. Please try again." ⚠ Preview counts weekends (server recomputes the real count) |
| `PermissionRequestSheet.tsx` | `{startTime, endTime}` today | end after start; today only, no overnight | "Couldn't submit your request. Please try again." Text says it takes effect immediately |
| `OvertimeRequestSheet.tsx` | `{estimatedEndAt, reason}` | only times after shift end (night-shift aware; workday rolls back before 06:00) and after now; reason required | "Couldn't submit your request. Please try again." Earliest time isn't refreshed while the sheet stays open |
| `MeetingSheet.tsx` | `{title, startAt, endAt}` | today + next 6 days; title required; for today, not inside the shift ("This is during your shift, so there's nothing to add.") | "Couldn't add the meeting. Please try again." Partly-overlapping meetings pass the phone check; day labels go stale after midnight |

---

## 18. Hooks reference

All in `src/hooks/` (exported from `src/hooks/index.ts`).

| Hook | Purpose | Query key | Endpoint |
|---|---|---|---|
| `useAuth` | Auth store selector | — | — |
| `useAttendanceStatus` | Today's status; polls 30 s until checked out; caches for offline | `["attendance-status", code]` | `GET /api/kiosk/status` |
| `useEffectiveAttendanceStatus` | Status + pending offline actions overlaid | — | — |
| `useCheckInOut` / `useSaveOfflineAttempt` | Online scan / offline save | invalidates status+history | `POST /api/kiosk/scan` |
| `useAttendanceHistory` | Infinite history (30/page) | `["attendance-history"]` | `GET /api/mobile/me/attendance` |
| `useRecentAttendance` | Last 14 records for chart | `["attendance-history","recent",n]` | same |
| `useOfficeLocation` | Office geofence | `["office-location"]` | `GET /api/kiosk/office-location` |
| `useGeofence` | Current GPS + distance + mocked flag; optional `pollMs` re-reads on a timer and on foreground (since 4 Dec) | — | expo-location |
| `useResolvedGeofenceTarget` / `useHybridTargets` | Which place to geofence | — | — |
| `useWorkSegment` / `useSwitchWorkSegment` | Segment status / switch | `["work-segment"]` | `/api/mobile/me/work-segment` |
| `useHybridPushHandling` | Handle hybrid push taps | — | — |
| `useFieldSummary` | Field distance/route/visits (polls 60 s) | `["field-summary"]` | `GET /api/mobile/me/field-summary` |
| `useAssignedPlaces` | Today's places (polls 120 s) | `["assigned-places"]` | `GET /api/mobile/me/assigned-places` |
| `useRoutePlanner` | Plan route, offline fallback | — | `POST /api/mobile/me/route-plan` |
| `useLogFieldVisit` / `useQueuedFieldVisit` | Direct / queued visit | — | `POST /api/mobile/field-visits` |
| `useTimedPermissions` / `useRequestTimedPermission` | Permissions | `["timed-permissions"]` | `/api/mobile/me/timed-permission` |
| `useOvertimeStatus` / `useRequestOvertime` | Overtime | `["overtime-requests"]` | `/api/mobile/me/overtime` |
| `useMeetings` / `useAddMeeting` / `useCancelMeeting` | Meetings | (KEY in file) | `/api/mobile/me/meetings` |
| `useLeaveRequests` / `useRequestLeave` / `useCancelLeaveRequest` / `useTodayLeave` | Leave | `["leave-requests"]` | `/api/mobile/me/leave-requests` |
| `useCancelTimedPermission` / `useCancelOvertime` (since 4 Dec) | Withdraw a permission / overtime request | invalidates `["timed-permissions"]` / `["overtime-requests"]` | `DELETE /api/mobile/me/timed-permission/:id` · `/overtime/:id` |
| `useSaveDateOfBirth` (since 1 Dec) | Save DOB once from `DateOfBirthScreen` | — | `POST /api/mobile/me/date-of-birth` |
| `useBirthdays` (since 4 Dec) | Upcoming birthdays (stale 10 min) | `["birthdays"]` | `GET /api/mobile/me/birthdays` |
| `useHolidays` | Holidays (1 h cache) | `["holidays"]` | `GET /api/mobile/holidays` |
| `useLateArrivals` | Own late check-ins | `["late-arrivals"]` | `GET /api/mobile/me/late-arrivals` |
| `useReimbursements` | Monthly reimbursement | `["reimbursements", month]` | `GET /api/mobile/me/reimbursements` |
| `useNotifications` | Derived notification list | — | — |
| `useChangePin` | Change PIN + apply tokens | — | `POST /api/mobile/change-pin` |
| `useFaceEnroll` | Face selfie | — | `POST /api/mobile/me/face-enroll` |
| `useUploadProfilePhoto` | Profile photo | — | `POST /api/mobile/me/profile-photo` |
| `useSubmitSupportTicket` | Report issue | — | `POST /api/mobile/support` |
| `useBiometricAuth` | Biometric availability / prompt | — | — |
| `useActivityPattern` | **Decorative** activity bars (not real data) | — | — |
| `useOfflineQueueSync` | App-lifetime queue sender | — | — |

---

## 19. API services and backend endpoints

All paths in **`src/api/endpoints.ts`**. Services in `src/api/services/`.

| Endpoint | Method | Service function | Auth |
|---|---|---|---|
| `/api/mobile/login` | POST | `authService.login` | body (org+code+PIN) |
| `/api/mobile/set-initial-pin` | POST | `authService.setInitialPin` | body |
| `/api/mobile/pin-reset/verify` · `/complete` | POST | `authService.verifyPinResetCode` · `completePinReset` | body |
| `/api/mobile/refresh` | POST | `authService.refresh` | refresh token |
| `/api/mobile/logout` | POST | `authService.logout` | refresh token |
| `/api/mobile/me` | GET / PATCH | `employeeService.getProfile` / `updateShiftReminders` | Bearer |
| `/api/mobile/me/face-enroll` | POST | `employeeService.enrollFace` | Bearer |
| `/api/mobile/me/profile-photo` | GET / POST | image URL / `uploadProfilePhoto` | Bearer |
| `/api/mobile/me/attendance` | GET | `employeeService.getAttendanceHistory` | Bearer |
| `/api/mobile/me/attendance/:id/photo` | GET | (image URL) | Bearer |
| `/api/mobile/change-pin` | POST | `employeeService.changePin` | Bearer |
| `/api/mobile/me/push-token` | POST | `employeeService.registerPushToken` | Bearer |
| `/api/mobile/me/timed-permission` (+ `/:id` DELETE, since 4 Dec) | GET / POST / DELETE | `attendanceService.*TimedPermission*`, `cancelTimedPermission` | Bearer |
| `/api/mobile/me/overtime` (+ `/:id` DELETE, since 4 Dec) | GET / POST / DELETE | `attendanceService.*Overtime*`, `cancelOvertime` | Bearer |
| `/api/mobile/me/date-of-birth` (since 1 Dec) | POST | `employeeService.saveDateOfBirth` | Bearer |
| `/api/mobile/me/birthdays` (since 4 Dec) | GET | `employeeService.getBirthdays` | Bearer |
| `/api/mobile/me/meetings` (+ `/:id` DELETE) | GET / POST / DELETE | `attendanceService.*Meeting*` | Bearer |
| `/api/mobile/me/leave-requests` (+ `/:id` PATCH) | GET / POST / PATCH | `leaveService.*` | Bearer |
| `/api/mobile/holidays` | GET | `leaveService.getHolidays` | Bearer |
| `/api/mobile/me/work-segment` | GET / POST | `workSegmentService.*` | Bearer |
| `/api/mobile/me/field-summary` | GET | `fieldService.getSummary` | Bearer |
| `/api/mobile/field-visits` (+ `/:id/photo`) | POST | `fieldService.logVisit` / visit queue | Bearer |
| `/api/mobile/me/assigned-places` (+ `/:id/skip`) | GET / POST | `assignedPlacesService.*` | Bearer |
| `/api/mobile/me/route-plan` · `/route-leg` | POST | `assignedPlacesService.plan` · `leg` | Bearer |
| `/api/mobile/support` | POST | `supportService.submit` | Bearer |
| `/api/mobile/me/reimbursements` | GET | `reimbursementService.getSummary` | Bearer |
| `/api/mobile/me/late-arrivals` | GET | `lateArrivalService.getAll` | Bearer |
| `/api/mobile/me/tracking-token` | POST | `locationService.recoverTrackingToken` | Bearer |
| `/api/kiosk/status` | GET | `attendanceService.getStatus` | Bearer (401 → refresh) |
| `/api/kiosk/scan` | POST | `attendanceService.scan` | **PIN in body** |
| `/api/kiosk/office-location` | GET | `locationService.getOfficeLocation` | public |
| `/api/kiosk/location` | POST | `locationService.sendPing` | `X-Tracking-Token` (fallback Bearer) |

Server errors come back as `{ error: "message", code?: "..." }` — read with `getErrorMessage()` (`src/utils/errors.ts`).

**Backend changes of 26 Nov that affect the app** (no app code changed — details in `changelog/CHANGELOG.md`, section 2026-11-28):
- **Hourly limits per employee** on POST `me/leave-requests` (10), `me/overtime` (10), `me/timed-permission` (15) →
  429 "Too many requests in a short time. Please wait a few minutes and try again." The request sheets show this server message.
- **Wrong PINs are recorded** at `/api/mobile/login` and `/api/kiosk/scan`; after 5 in 30 min the admin gets a
  "Repeated wrong PIN attempts" alert. Nothing changes on the phone.
- New backend route `POST /api/mobile/me/date-of-birth` — *(correction: used by the app since 1 Dec, `DateOfBirthScreen`)*.

**Backend changes of 30 Nov – 3 Dec that affect the app** (backend `changelog/CHANGELOG.md`, 2026-11-30 to 2026-12-03).
*Correction (4 Dec): this block was written as if the app had not changed. The app commit `4e24e92` (1 Dec) already
added "Check in again" and the date of birth screen, and `0978869` (4 Dec) handles `LEFT_AREA` — see the 4 Dec block below.*
- **OFFICE employees are checked out automatically** after 3 reliable pings in a row outside the office (unless a
  timed permission, pending or approved, covers that time). `/api/kiosk/location` then answers
  `{ tracking: false, reason: "LEFT_AREA" }`. The app already stops tracking on `tracking: false`
  (`src/services/locationTracking.ts` ~line 321) **but ignores `reason`**, so the only explanation the employee gets is
  the push "You were checked out". The app has no "Check in again" (no RESUME support) and the backend allows one
  normal check-in per day, so the employee most likely can't continue from the phone that day — they must use
  "Check in again" on web My Page.
- **Grace period outside the area 10 → 5 min** (HYBRID / FIELD warnings and push texts now say 5 minutes).
- **Cancelling an approved leave** (`PATCH me/leave-requests/[id]`, which the app uses) now also sets `cancelledAt`
  and shows the admin an "Approved leave cancelled" alert. Nothing changes on the phone.
- `GET /api/mobile/me` has a new `needsDateOfBirth` field — not used by the app.
- Kiosk-scan accuracy tolerance 300 → 100 m: **no effect on the app** (it doesn't send `accuracy`; its check-ins are judged on distance only).
- Web-only changes (browser binding, Day Details calendar, tab titles, tab security) don't touch the app.

**Backend changes of 3–4 Dec that affect the app** (backend `changelog/CHANGELOG.md`, 2026-12-03 and 2026-12-04):
- **Role (job title):** `GET /api/mobile/me` sends `jobTitle` (set by an admin only; the short-lived
  `POST /api/mobile/me/work-profile` and the `needsWorkProfile` prompt of 3 Dec were removed on 4 Dec, and `department`
  is no longer sent). On 4 Dec an admin data update gave **30 employees** their job titles, so the role line now shows for them.
- **OFFICE automatic check-out now waits 20 minutes:** an OFFICE employee is checked out only after **20 minutes
  continuously outside** the office area (was: 3 readings in a row), still unless a permission covers that time. The
  check-out time is when they left. `/api/kiosk/location` still answers `{ tracking: false, reason: "LEFT_AREA" }`; the app
  now saves that reason (`sessionEndedReason`) and shows `AutoCheckoutNotice`. The 5-minute warning push says "After 20
  minutes away you'll be checked out."
- **`GET /api/mobile/me/birthdays`** (new): next 5 birthdays in the organization, day and month only (no year), with
  `initials`, `dateLabel` "12 Dec", `inDays`, `isYou`. The app shows 2.
- **`GET /api/mobile/me/leave-requests`** adds `markedByAdmin` (leave the admin entered can't be cancelled from the phone).
- The web kiosk and web My Page also got "Check in again" — same server rule (`canResume`) as the app.

---

## 20. State stores (Zustand) and local storage keys

| Store (`src/store/`) | Holds | Persisted? |
|---|---|---|
| `authStore` | status, tokens, user | Tokens → SecureStore; profile → `checkin.cachedProfile` |
| `attendanceSessionStore` | activeAttendanceId, checkedInAt, isTracking, trackingWarning, `sessionEndedReason` (since 4 Dec: "LEFT_AREA" when the server checked the employee out for leaving the office; cleared on the next check-in or Dismiss) | `checkin.attendanceSession` (warning not persisted; `sessionEndedReason` **is** persisted, it usually arrives while the app is in the background) |
| `settingsStore` | biometric unlock, fingerprint check-in, shift reminders, live location, last org code | `checkin.settings` (v1 migration) |
| `offlineQueueStore` | offline items, config, last status, notice | via offlineQueue service |
| `visitQueueStore` | queued visits | via visitQueue service |
| `checkInDraftStore` | draft selfie photo | no |
| `hybridPromptStore` | hybrid push hint | no |
| `notificationStore` | read / dismissed notifications | yes (custom save to AsyncStorage) |
| `trackingFixStore` | opens TrackingReadinessSheet | no |

**AsyncStorage keys** (non-secret): `checkin.cachedProfile`, `checkin.attendanceSession`, `checkin.settings`,
`checkin.offlineQueue`, `checkin.offlineQueue.photo.<id>`, `checkin.offlineQueue.overtimePhoto.<id>`,
`checkin.offlineConfig`, `checkin.lastKioskStatus`, `checkin.visitQueue`, `checkin.visitQueue.photo.<id>`,
`checkin.trailBuffer`, `checkin.trackingTokens`, `checkin.serverTimeAnchor`.

**SecureStore keys** (secret): access/refresh tokens (`src/utils/secureStorage.ts`), `checkin.offlinePin.<clientId>`,
`checkin.pinVerifier.<code>`, `checkin.pinAttempts.<code>`, `checkin.savedPin.<code>`.

> Clearing app data on the phone (Settings → Apps → Inzivo → Clear storage) resets all of the above.

---

## 21. Components

- `components/ui/` — design system: `Button` (primary/danger are outlined), `Card`, `Pill`, `Toggle`, `TextField`,
  `BottomSheet`, `SegmentedControl`, `Screen`, `Icon`, `HeroCard`, `ListRow`, `LoadingView`, `ErrorView`,
  `EmptyState`, `IssueDialog` (blocking error modal), `TrackingReadinessSheet`, animations (`Rise`, `PulseRing`,
  `AmbientGlow`, `animation.ts`, `useReducedMotion`). Rules in `DESIGN_KIT.md`.
- `components/dashboard/` — `PresenceCard` (hero gauge + live timer + tracking state), `HybridSegmentCard`,
  `WorkSegmentCard`, `FieldVisitCard`, `AssignedPlacesCard`, `PendingSyncCard`, `LateNoticeCard`, `LeaveNoticeCard`,
  `LeaveBalanceCard`, `OvertimeStatusCard`, `PermissionStatusCard`, `RecentHistoryCard`, `WeeklyHoursChart`,
  `ReimbursementCard`, `VisitFormFields`, `BarSpark`.
- `components/camera/PhotoCaptureView.tsx` — camera in a Modal; waits for camera ready; resizes to 1280 px wide, JPEG 0.6.
- `components/checkin/` — `PinBoxInput`, `SlideToConfirmTrack`, `TimeSlotPicker`.
- `components/ErrorBoundary.tsx` — catches crashes, shows fallback; logs to console only (**no crash reporting SDK**).

---

## 22. Types, utils and theme

- `src/types/` — `attendance.ts` (ScanRequest/Result, KioskStatus, segments, leave, overtime, meetings, field, routes),
  `employee.ts` (`WorkMode`, profile), `auth.ts`, `location.ts`, `reimbursement.ts`, `support.ts`, `lateArrival.ts`.
  Keep these in sync with backend responses.
- `src/utils/` — `geo.ts` (Haversine, position with timeout), `errors.ts` (`isNetworkError`, `getErrorMessage`),
  `attendanceGrouping.ts` (day grouping, worked/paused time — mirrors backend `lib/attendanceHours.ts`),
  `navigation.ts` (turn-by-turn math), `reimbursement.ts` (formatting), `secureStorage.ts`, `sha256.ts` (pure JS).
- `src/theme/` — `colors.ts`, `typography.ts` (Inter, Space Grotesk), `spacing.ts`, `effects.ts` (gradients, motion, shadows).
  Note: some legacy color names (`lime*`) now hold brand orange.

---

## 23. Android native project

- `android/` generated by Expo prebuild (git-ignored). Package `com.anonymous.checkinapp`, version 1.0.0 (code 1).
- Gradle wrapper 8.14.3, New Architecture on, Hermes on, edge-to-edge on.
- Release build is signed with the **debug keystore** locally — EAS uses remote credentials for real builds.
- Manifest: location (incl. background), foreground service location, camera, biometric, notifications,
  ignore-battery-optimizations, `usesCleartextTraffic=true`.
- `trackingReadiness.ts` hard-codes the package name `com.anonymous.checkinapp` — **update it if the package changes**.

---

## 24. Important constants (timers, limits)

| Constant | Value | File |
|---|---|---|
| `PING_INTERVAL_MS` | 2 min (OFFICE / FIELD) | `services/locationTracking.ts` |
| `FAST_PING_INTERVAL_MS` | 1 min (WFH / HYBRID) | same |
| `FIELD_SAMPLE_INTERVAL_MS` | 10 s | same |
| Outbox limits | 3000 samples, 3 days, 120 per batch | same |
| Admin "Offline" threshold | 3 min (backend) | backend `DashboardWorkspace.tsx` |
| `TRACKING_HEALTH_CHECK_MS` | 45 s | `navigation/RootNavigator.tsx` |
| `MIN_AWAY_FOR_RELOCK_MS` | 8 s | same |
| `REAUTH_GRACE_MS` / `TRACKING_START_GRACE_MS` | 2 s / 5 s | same |
| `RECONCILE_DEBOUNCE_MS` | 8 s | `App.tsx` |
| `FOCUS_COOLDOWN_MS` | 8 s | `config/reactQueryLiveSync.ts` |
| Offline sync retry | 60 s | `hooks/useOfflineQueueSync.ts` |
| Offline max age default | 360 min | `services/offlineQueue.ts` |
| Max stored photo | 1.5 MB (chars) | offlineQueue / visitQueue |
| Local PIN attempts | 5 | `services/pinVerifier.ts` |
| Tracking token lifetime (local) | 3 days | `services/trackingTokens.ts` |
| axios timeout | 15 s (scan / PIN calls 60 s) | `api/client.ts`, services |
| React Query | retry 1, staleTime 30 s | `providers/AppProviders.tsx` |
| Server clock drift allowed | 2 min | `api/client.ts` |
| Dashboard RANGE re-read while a session is open (since 4 Dec) | 45 s + on foreground | `screens/dashboard/DashboardScreen.tsx` → `useGeofence` |
| Upcoming birthdays shown | 2 (server sends 5) | `components/dashboard/BirthdaysCard.tsx` |
| Birthdays query staleTime | 10 min | `hooks/useBirthdays.ts` |
| OFFICE auto check-out after leaving the office (backend, since 4 Dec) | 20 min continuously outside | backend `lib/autoCheckout.ts` `LEFT_OFFICE_CHECKOUT_AFTER_MS` |

---

## 25. Troubleshooting — where to find the issue

| Symptom | Likely cause | Look here |
|---|---|---|
| App crashes on start: "EXPO_PUBLIC_API_URL is not set" | `.env` missing | `.env`, `src/config/env.ts` — then restart Metro |
| Every request fails / "Network Error" | Wrong backend URL, ngrok URL changed, phone not on same network, `localhost` used on a real phone | `.env`, `src/api/client.ts`; open the URL in the phone browser |
| ngrok returns HTML instead of JSON | ngrok interstitial | header `ngrok-skip-browser-warning` already set in `client.ts`; check URL |
| Login fails with "device not approved" type error | Server binds employee to first phone (`X-App-Device-Id`) | Admin must approve the new device on the backend |
| Logged out unexpectedly | Refresh token rejected by server (expired/revoked, PIN changed elsewhere) | `authStore.refreshSession`, `client.ts` interceptor, backend `/api/mobile/refresh` |
| Goes to SetupPin after login | Temp PIN → `PIN_CHANGE_REQUIRED` (expected) | `LoginScreen.tsx` |
| Stuck on Face Enrollment screen | `faceVerificationEnabled` false on profile | `FaceEnrollmentScreen.tsx`; admin can set exempt on backend |
| Check-in says out of range but user is at office | GPS accuracy, wrong office/home coordinates on backend, wrong workMode | `useGeofence.ts`, `useResolvedGeofenceTarget.ts`, `utils/geo.ts`, backend office location / employee home |
| Check-in blocked "mock location" | Fake GPS app / developer mock location on | `useGeofence.ts` (`position.mocked`) |
| Check-in error message from server | Business rule (wrong PIN, already checked in, leave, geofence) | Message shown in `IssueDialog`; backend `/api/kiosk/scan` |
| Camera black / photo fails | Camera not ready, permission | `components/camera/PhotoCaptureView.tsx` |
| "Location tracking couldn't start. Set this app's location permission to "Allow all the time"…" | Android refused to start background location, usually because the permission is "Allow only while using the app" (since 4 Dec the app catches this, § 12) | Phone Settings → Apps → this app → Location → Allow all the time, then Fix now; `services/trackingReadiness.ts`, `services/locationTracking.ts` |
| Admin sees employee "Offline" while checked in | Background task killed by battery saver; background permission not "Allow all the time"; no network; Live location toggle off | `services/locationTracking.ts`, `services/trackingReadiness.ts`, `TrackingReadinessSheet`, PresenceCard warning; phone battery settings (MIUI/HyperOS, Samsung, Oppo are aggressive) |
| Location pings rejected 403 | Tracking token missing | `services/trackingTokens.ts`, `locationService.sendPing` (auto-recovers) |
| Screen flickering after check-in (Xiaomi etc.) | OEM AppState blips | Guards in `App.tsx`, `RootNavigator.tsx`, `reactQueryLiveSync.ts` |
| Fingerprint prompt closes immediately | Android closes prompt before focus / weak sensor | `services/biometrics.ts`, `RootNavigator.tsx` |
| Fingerprint lock asks again and again | Relock timing | `MIN_AWAY_FOR_RELOCK_MS` in `RootNavigator.tsx` |
| Offline check-in never sends | Not signed in, still offline, item failed (too old / rejected) | Home `PendingSyncCard`; `services/offlineQueue.ts` (`classify`, `runSync`); `useOfflineQueueSync.ts` |
| Offline option not shown | Org has offline disabled on backend / no status cached yet | `offlineCheckInEnabled` in `/api/kiosk/status`; `rememberKioskStatus` |
| "PIN locked" offline | 5 wrong local attempts | `services/pinVerifier.ts` — an online check-in resets it |
| Field visits stuck "Saving" | Check-in still offline, no network | `services/visitQueue.ts` |
| Field distance looks wrong | GPS samples missing (killed task / poor GPS) | `locationTracking.ts` field sampling, backend field-summary |
| Map blank | No internet to unpkg / OSM tiles | `screens/map/LiveMapScreen.tsx`, `navigation/navMapHtml.ts` |
| Navigation route straight line | Route server unavailable → fallback | `useRoutePlanner.ts`, backend route-plan (openrouteservice) |
| No push notifications | Permission denied, FCM credentials missing on EAS, token not registered | `services/notifications.ts`, Profile toggle shows the error reason; EAS credentials |
| Dashboard data stale after reopening | Refetch on foreground | `config/reactQueryLiveSync.ts`, query `staleTime` in hooks |
| Profile photo not updating | Image cache | `ProfileScreen.tsx` uses `?v=<timestamp>` nonce |
| Red screen / fallback error screen | Render crash | `components/ErrorBoundary.tsx`; Metro logs |
| Build fails | Native deps / Gradle | `npx expo run:android` output, EAS build log link; try `npx expo prebuild --clean` |
| "Too many requests in a short time. Please wait a few minutes and try again." on a leave / permission / overtime request | backend hourly limit per employee (since 26 Nov) | backend doc § 10.13; admin can delete the `emp-action:*` row in `RateLimitBucket` |
| Admin says they got "Repeated wrong PIN attempts" for this employee | 5+ wrong PINs in 30 min (phone, kiosk or web) | backend `PinFailure` table (source + IP); regenerate the PIN if it wasn't the employee |
| OFFICE employee: tracking stopped by itself; Home shows "Checked out automatically"; push "You were checked out" | backend auto check-out after leaving the office area (30 Nov: 3 pings outside; **since 4 Dec: 20 min continuously outside**; no permission covering it) | backend doc § 10.2; `AttendanceEvent` kind `AUTO_CHECKOUT` trigger `LEFT_AREA`; notice: `AutoCheckoutNotice` + `sessionEndedReason`; employee continues with "Check in again" (phone, kiosk or web) if `canResume` |
| "Check in again" button missing after a check-out | `canResume` false: already resumed today / daily limit, shift over, or an older server | `GET /api/kiosk/status` `canResume` / `resumeUsed`; backend doc § 10.7 |
| "Connection needed — Checking in again needs an internet connection" | RESUME is never saved offline | `CheckInOutScreen.tsx` (`isResume`) |
| Role line missing under the name | `jobTitle` not set — only an admin can set it (employee page → Role) | `GET /api/mobile/me` `jobTitle`; backend admin employee page |
| Stuck on "When's your birthday?" | by design until a DOB is saved (`needsDateOfBirth`) | `DateOfBirthScreen.tsx`; admin can set it on the employee page |
| Cancel button missing on an approved leave | leave was entered by the admin (`markedByAdmin`) or has already started | `RequestsScreen.tsx` |
| Fingerprint option missing on check-in after an offline check-in (before 4 Dec) | saved PIN not re-checked / not saved after local verify | fixed in `8d18e45`; `CheckInOutScreen.tsx` |
| Warning push now says "Return within 5 minutes" (was 10) | backend grace period shortened on 30 Nov | backend `lib/pauseReplay.ts` `GRACE_PERIOD_MS` |

### How to see logs
- Development: Metro terminal (`npm run start`) shows `console.warn` / errors.
- Android device logs: `adb logcat` (filter `ReactNativeJS`).
```powershell
adb logcat *:S ReactNativeJS:V
```
- Network: `EX_DEV_CLIENT_NETWORK_INSPECTOR=true` — use the dev-client's network inspector / React Native DevTools (press `j` in Metro).
- Backend side: check the Next.js server logs for the same request (headers `X-App-*` identify phone and app version).

---

## 26. Known quirks and things to watch

- **README is outdated** (see § 1).
- **Expo docs version mismatch:** `AGENTS.md` says v57; installed SDK is **54**.
- **AppTabs never unmounts** after login — screens stay mounted, so data refresh relies on React Query polling,
  foreground invalidation, and explicit refetch on focus (e.g. RequestsScreen). Do not conditionally render AppTabs
  (causes react-native-screens errors).
- **Android OEM quirks (MIUI/HyperOS etc.)** cause fake background/foreground events — several debounce/grace timers exist; don't remove them.
- **Ping interval must stay < 3 min** or admin dashboard shows the employee flickering Offline.
- `react-native-maps` is installed but unused.
- `useActivityPattern` bars are decorative, not real ping history.
- No automated tests, no lint script, no crash reporting (Sentry etc.) are set up.
- `usesCleartextTraffic: true` allows `http://` — fine for dev; production should use `https://`.
- Android package is still `com.anonymous.checkinapp` (also hard-coded in `trackingReadiness.ts` and in `google-services.json`).
- `.env` is git-ignored — every developer needs their own.
- **"Check in again" (RESUME)** is supported since 1 Dec (`4e24e92`, § 11) — earlier versions of this file said it wasn't.
  It is never queued offline.
- **Date of birth** is asked by the app since 1 Dec (`DateOfBirthScreen`, blocking) and **upcoming birthdays** are shown
  on Home since 4 Dec (`BirthdaysCard`).
- **`reason: "LEFT_AREA"`** is handled since 4 Dec (`0978869`): `locationTracking.ts` stores it as `sessionEndedReason`
  and Home shows `AutoCheckoutNotice`. Its text is hard-coded to "20 minutes" — keep it in step with the backend
  `LEFT_OFFICE_CHECKOUT_AFTER_MS`.
- **Role is admin-only and read-only** in the app (`jobTitle`). A `WorkProfileScreen` asking the employee for department
  and role existed only on 3–4 Dec (`4c47ca4`, removed in `496922d`); `department` is no longer in the `Employee` type.
- Cancel rules in `RequestsScreen` (approved leave until its first day, not admin-entered) are a phone-side copy of the
  server's rules — the server is the real check. The IST "today" is computed as `Date.now() + 5.5 h`.
- (4 Dec) The folder is now a git repository and was clean apart from these docs (the older list of uncommitted files no longer applies).
- The server allows cancelling approved leave up to and including its first day (IST), matching the phone's check.
- (4 Dec, `570a1c1`) The "tracking couldn't start" flag lives only in memory: if the app is closed and reopened, the
  sheet trusts Android's "granted" again until the next failed start.
