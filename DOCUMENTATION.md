# Inzivo Check-In — Mobile App (checkin-native) — Full Documentation

> Purpose of this file: anyone opening this folder should be able to understand **what the app does, what
> technology it uses, how each part works, and where to look when something breaks**.
>
> Last updated: 25 Nov 2026. Read [§ 1 – Note on older docs](#1-note-on-older-docs) first.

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
| `useGeofence` | Current GPS + distance + mocked flag | — | expo-location |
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
| `/api/mobile/me/timed-permission` | GET / POST | `attendanceService.*TimedPermission*` | Bearer |
| `/api/mobile/me/overtime` | GET / POST | `attendanceService.*Overtime*` | Bearer |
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

---

## 20. State stores (Zustand) and local storage keys

| Store (`src/store/`) | Holds | Persisted? |
|---|---|---|
| `authStore` | status, tokens, user | Tokens → SecureStore; profile → `checkin.cachedProfile` |
| `attendanceSessionStore` | activeAttendanceId, checkedInAt, isTracking, trackingWarning | `checkin.attendanceSession` (warning not persisted) |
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
- Uncommitted local changes at time of writing: `.env.example`, `package.json`, `SlideToConfirmTrack.tsx`, `DashboardScreen.tsx`.
