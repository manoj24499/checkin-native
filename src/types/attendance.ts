import type { WorkMode } from "./employee";

export type AttendanceAction = "CHECK_IN" | "CHECK_OUT";
// QR is kept only so historical records (from before QR was removed) still
// type-check — no new QR-method attendance is produced anymore.
export type AttendanceMethod = "QR" | "PIN";

export interface AttendancePauseInterval {
  pausedAt: string;
  resumedAt: string | null;
  /** Why it paused (server sends it since 16 Dec): a permission, a break between check-out and check-in again,
   * or away from the work area. Missing on older servers: treated as away. */
  reason?: "geofence" | "permission" | "break";
}

/** A permission of a work day (GET /api/mobile/me/day-breakdown). Every permission pauses work whatever the
 * admin decided; `status` is the decision on record. */
export interface DayPermission {
  id: string;
  /** Work day, "YYYY-MM-DD" (IST). */
  dayKey: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  pausedFrom: string | null;
  pausedTo: string | null;
  pausedMs: number;
  /** Entered by an admin (manual entry). */
  manual: boolean;
  /** Why there is no pause (null when there is one). Missing on an older server. */
  notPaused?: "upcoming" | "running" | "outside" | null;
}

/** An overtime request of a work day, with the time worked past the shift end (null: no shift that day). */
export interface DayOvertime {
  id: string;
  dayKey: string;
  estimatedEndAt: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  workSummary: string | null;
  overtimeMs: number | null;
}

export interface DayBreakdownExtras {
  permissions: DayPermission[];
  overtime: DayOvertime[];
}

/** Today's (or a past day's) minutes per place — HYBRID only. Each figure is
 * net of any pause overlapping it, so officeMinutes + homeMinutes is the
 * worked time (TRANSIT is not work). */
export interface SegmentMinutes {
  officeMinutes: number;
  homeMinutes: number;
  transitMinutes: number;
}

/** One stretch of a session's work-segment timeline (see /api/mobile/me/attendance). */
export interface AttendanceSegment {
  mode: WorkSegmentMode;
  heading: HybridPlace | null;
  startedAt: string;
  endedAt: string | null;
}

export interface AttendanceRecord {
  id: string;
  type: AttendanceAction;
  method: AttendanceMethod;
  timestamp: string;
  hasPhoto: boolean;
  pauses?: AttendancePauseInterval[];
  // The session's segment timeline (CHECK_IN rows of FIELD/HYBRID sessions).
  // Optional so an older backend that doesn't send it reads as "no segments".
  segments?: AttendanceSegment[];
  // HYBRID CHECK_IN rows only (null otherwise).
  segmentMinutes?: SegmentMinutes | null;
}

export interface AttendanceHistoryPage {
  records: AttendanceRecord[];
  nextCursor: string | null;
}

// The choice a FIELD or WFH-workMode employee makes at check-in each day —
// see CheckInOutScreen's Office/Field and Home/Office pickers and
// /api/kiosk/scan. A WFH employee's picker only ever produces "OFFICE" (for
// a day they're actually coming in) or omits this field entirely (an
// ordinary day from home) — there's no "HOME" value, since omitting it
// already means exactly that for a WFH profile.
// "HOME" only ever comes back from the server, for a HYBRID check-in made
// inside the home geofence — this app never sends it (a hybrid check-in
// omits checkInMode and lets the server pick office or home).
export type CheckInMode = "OFFICE" | "FIELD" | "HOME";

/** The two places a HYBRID employee works from (also a TRANSIT segment's heading). */
export type HybridPlace = "OFFICE" | "HOME";

// The employee's *current* segment during an active check-in — unlike
// CheckInMode above (fixed for the whole day, set once at check-in), this
// changes over the day: auto-detected via GPS (see /api/kiosk/location) or
// manually switched (see useSwitchWorkSegment).
//  - FIELD employees: OFFICE / FIELD.
//  - HYBRID employees: OFFICE / HOME / TRANSIT (travelling between the two —
//    not counted as work time).
// mode is null for everyone else, or when not currently checked in.
export type WorkSegmentMode = "OFFICE" | "FIELD" | "HOME" | "TRANSIT";

export interface WorkSegmentStatus {
  mode: WorkSegmentMode | null;
  startedAt: string | null;
  // HYBRID only — all optional so an older backend reads as "not travelling".
  /** TRANSIT only: where they're travelling to. */
  heading?: HybridPlace | null;
  /** When the "have you arrived?" push went out for the current transit window. */
  promptedAt?: string | null;
  /** TRANSIT only: minutes since the transit started. */
  transitMinutes?: number | null;
  /** TRANSIT only: when the 45-minute window runs out. */
  transitWindowEndsAt?: string | null;
  /** True while TRANSIT is open and its window has run out — ask "Arrived / Still travelling". */
  transitExpired?: boolean;
}

/** Body for POST /api/mobile/me/work-segment (see HYBRID_API_CONTRACT.md). */
export type WorkSegmentSwitchRequest =
  // FIELD: manual Office/Field correction. HYBRID: "I've arrived" (or a direct correction).
  | { mode: "OFFICE" | "FIELD" | "HOME" }
  // HYBRID: "Switch to Home" / "Switch to Office" — starts travelling.
  | { mode: "TRANSIT"; heading: HybridPlace }
  // HYBRID, only while TRANSIT: "Still travelling" — a fresh 45-minute window.
  | { extend: true };

export interface GeofencePoint {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

/** /api/kiosk/status's `hybrid` block — non-null only for HYBRID employees. */
export interface HybridStatus {
  officeTarget: GeofencePoint | null;
  homeTarget: GeofencePoint | null;
  /** True while checked in: location pings drive arrival/departure detection. */
  trackingRequired: boolean;
  transitWindowMinutes: number;
  /** Today's session so far (up to check-out, or now). */
  segmentMinutes: SegmentMinutes | null;
}

export type KioskStatus =
  | { exists: false }
  | {
      exists: true;
      name: string;
      workMode: WorkMode;
      checkedIn: boolean;
      checkedOut: boolean;
      checkInAt: string | null;
      checkOutPhotoRequired: boolean;
      isPaused: boolean;
      // Every pause (geofence or timed-permission) against today's CHECK_IN,
      // open or closed — lets the client compute a live, pause-adjusted
      // "worked so far" figure via computeWorkedMs (attendanceGrouping.ts)
      // and a live "outside time" counter for whichever one is still open.
      pauses: AttendancePauseInterval[];
      // From today's CHECK_IN record, if any — survives app restarts/reloads
      // (unlike ScanResult, which only reflects this session's own mutation).
      lateMinutes: number | null;
      leaveType: LeaveType;
      // Only set for FIELD-workMode employees, from today's CHECK_IN. Null
      // before they've checked in yet today.
      checkInMode: CheckInMode | null;
      // Today's assigned shift start/end ("HH:mm", 24-hour, IST) — see
      // /api/kiosk/status. Both null together when no shift is assigned
      // that day (e.g. most FIELD workers) — shiftEndTime alone also
      // restricts the overtime-request time picker.
      shiftStartTime: string | null;
      shiftEndTime: string | null;
      // Organization setting: whether this app may save a check-in/out on
      // the phone while offline and send it later (see services/offlineQueue.ts),
      // and how old such a saved attempt may be when it reaches the server.
      // Optional so an older backend that doesn't send them reads as "off".
      offlineCheckInEnabled?: boolean;
      offlineMaxAgeMinutes?: number;
      // Current segment (FIELD/HYBRID) — null when not checked in / no
      // segment. Optional: older backends don't send these.
      segment?: WorkSegmentStatus | null;
      hybrid?: HybridStatus | null;
      // True once today's check-in and check-out exist and the employee may check in again (up to a daily limit,
      // and not after the shift ends). Optional: older backends don't send it, which reads as "no".
      canResume?: boolean;
    };

// Set only for CHECK_IN results, computed server-side from the employee's
// admin-configured shift start time (see /api/kiosk/scan). NONE means either
// on time, or the employee has no shift start time configured.
export type LeaveType = "NONE" | "PERMISSION" | "HALF_DAY";

// A self-declared "pause my work time from X to Y" request during an active
// check-in (e.g. 2:00 PM–4:00 PM) — distinct from the server-computed
// LeaveType.PERMISSION lateness classification above, which is unrelated.
// Requires admin approval before it does anything. See
// RequestTimedPermissionScreen and /api/mobile/me/timed-permission.
//  - "pending": submitted, awaiting an admin decision.
//  - "rejected": declined — terminal, a new request can be submitted.
//  - "scheduled": approved, but its start time hasn't been reached yet.
//  - "active": approved and the linked pause is currently open.
//  - "resolved": the pause has closed (returned in range, or auto-checked-out).
export type TimedPermissionStatus = "pending" | "rejected" | "scheduled" | "active" | "resolved";

export interface TimedPermission {
  id: string;
  startTime: string;
  endTime: string;
  status: TimedPermissionStatus;
  /** Work is paused by it right now, whatever the admin decided (every permission pauses since 16 Dec). */
  pauseOpen?: boolean;
  /** When the employee ended it early with "I'm back" (the server sends it since 16 Dec). */
  endedEarlyAt?: string | null;
}

export interface TimedPermissionRequest {
  startTime: string;
  endTime: string;
}

export type OvertimeRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

// A self-declared "I need to keep working past my normal end" request during
// an active check-in — unlike TimedPermission above, this takes effect the
// moment it's created: the shift-end reminder push uses estimatedEndAt
// instead of the normal shift end right away, and it shows up on the admin
// dashboard immediately. `status` is the admin's after-the-fact
// approve/reject for their own record — it never gates anything the
// employee can already do. See RequestOvertimeScreen and
// /api/mobile/me/overtime.
export interface OvertimeRequest {
  id: string;
  estimatedEndAt: string;
  reason: string;
  status: OvertimeRequestStatus;
  /** True while this is still the active request governing the reminder/
   * checkout flow — false once closed out with a work summary at checkout. */
  active: boolean;
}

export interface OvertimeRequestInput {
  estimatedEndAt: string;
  reason: string;
}

export type MeetingStatus = "PENDING" | "APPROVED" | "REJECTED";

/**
 * A meeting the employee added outside their shift hours (see /api/mobile/me/meetings). It waits for the admin's
 * approval; once approved, its time is added to the worked hours of `workDay`.
 */
export interface Meeting {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  createdAt: string;
  /** Not finished yet. */
  upcoming: boolean;
  /** Absent from servers older than 12 Dec 2026 (meetings there needed no approval). */
  status?: MeetingStatus;
  /** IST "YYYY-MM-DD" its hours count on: the start date, or the day before if it starts before 6:00 AM. */
  workDay?: string;
  /** Can still be cancelled: pending, or approved and not finished. */
  canCancel?: boolean;
  /** APPROVED only: milliseconds added to `workDay`'s worked hours (the part not already inside a check-in). */
  creditMs?: number | null;
}

export interface MeetingInput {
  title: string;
  startAt: string;
  endAt: string;
}

export interface ScanResult {
  id: string;
  name: string;
  employeeCode: string;
  type: AttendanceAction;
  timestamp: string;
  lateMinutes: number | null;
  leaveType: LeaveType;
  checkInMode: CheckInMode | null;
  // Only on an offline upload (ScanRequest.offline): the record was made from
  // a saved attempt, `timestamp` is its capture time, and
  // `offlineOutsideArea` means the saved location was outside the work area
  // (accepted anyway and flagged for the admin — not an error).
  recordedOffline?: boolean;
  offlineOutsideArea?: boolean;
  // The same clientId had already been recorded (an earlier reply was lost).
  idempotentReplay?: boolean;
  // Per-session secret for /api/kiosk/location uploads (sent as X-Tracking-Token).
  // Returned only once, on the response that actually created a CHECK_IN — never
  // on CHECK_OUT or an idempotentReplay. See services/trackingTokens.ts.
  trackingToken?: string;
}

/** Sent only when uploading an attempt saved on the phone while offline. */
export interface ScanOfflineInfo {
  // Idempotency key made on the phone per attempt (16-64 chars, [A-Za-z0-9-]).
  clientId: string;
  // Device clock at the moment of the action (ISO).
  capturedAt: string;
  // Whether the phone could show its clock wasn't changed since its last
  // contact with the server (see recordServerTime in api/client.ts).
  timeVerified: boolean;
}

export interface ScanRequest {
  employeeCode: string;
  pin: string;
  action: AttendanceAction;
  photo?: string;
  latitude?: number;
  longitude?: number;
  // Set when the OS flags the reading as coming from a mock location
  // provider (Android only) — the server rejects check-in outright if true.
  mocked?: boolean;
  // Sent on CHECK_IN by FIELD-workMode employees (their Office/Field choice)
  // and by WFH-workMode employees who chose Office for the day — see
  // CheckInOutScreen. Omitted otherwise, preserving each profile's default.
  checkInMode?: CheckInMode;
  // Only meaningful on CHECK_OUT, and only when the employee has an active
  // OvertimeRequest — optional even then, never required to check out.
  overtimeSummary?: string;
  overtimeSummaryPhoto?: string;
  // Vehicle odometer (km): the start reading on a Field CHECK_IN, the end
  // reading on the matching CHECK_OUT. Required by the app for Field sessions.
  odometerKm?: number;
  // Present only for an offline-saved attempt being sent later — see
  // services/offlineQueue.ts. Requires the bearer token (sent by apiClient).
  offline?: ScanOfflineInfo;
}

// A request for one or more whole calendar days off — distinct from
// TimedPermission (a same-day, hours-long pause during an active check-in)
// and from LeaveType above (an auto-computed lateness classification with a
// confusingly similar name, unrelated to this). Requires admin approval —
// see RequestLeaveScreen and /api/mobile/me/leave-requests.
export type TimeOffType = "CASUAL" | "SICK" | "EARNED";
// CANCELLED: withdrawn by the employee themselves — only ever reachable from
// PENDING (see useCancelLeaveRequest). Terminal, same as REJECTED.
export type TimeOffRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface TimeOffRequest {
  id: string;
  type: TimeOffType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: TimeOffRequestStatus;
  // Only ever set alongside a REJECTED decision.
  reviewNote: string | null;
  // Leave the admin entered for the employee: it can't be cancelled from the phone. Absent on an older server.
  markedByAdmin?: boolean;
}

export interface TimeOffRequestInput {
  type: TimeOffType;
  startDate: string;
  endDate: string;
  reason?: string;
}

// This year's quota/used/remaining for one leave type — see
// /api/mobile/me/leave-requests and lib/timeOff.ts (backend). "remaining" is
// always derived server-side from approved days used, never stored.
export interface LeaveBalance {
  type: TimeOffType;
  quota: number;
  used: number;
  remaining: number;
}

export interface PublicHoliday {
  id: string;
  date: string;
  name: string;
}

// A manually-logged stop during a Field day (see CheckInOutScreen's Map tab
// and /api/mobile/field-visits) — distinct from the passive GPS trail.
export interface FieldVisit {
  id: string;
  name: string;
  description?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  remarks?: string | null;
  reachedAt: string;
  latitude: number;
  longitude: number;
}

export interface FieldVisitRequest {
  name: string;
  description?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  remarks?: string;
  photo: string;
  latitude: number;
  longitude: number;
  /** Set when this visit completes a place the admin assigned. */
  assignedPlaceId?: string;
  /** Idempotency key (16-64 chars [A-Za-z0-9-]): a resend with the same id never creates a second visit. */
  clientId?: string;
  /** ISO time the worker reached the place (tapped Save), for visits sent later from the queue. */
  reachedAt?: string;
}

// A place an admin assigned to this field worker for a day (see /api/mobile/me/assigned-places).
export type AssignedPlaceStatus = "PENDING" | "VISITED" | "SKIPPED";

export interface AssignedPlace {
  id: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  description: string | null;
  contactName: string | null;
  contactPhone: string | null;
  notes: string | null;
  sortOrder: number;
  status: AssignedPlaceStatus;
  skipReason: string | null;
  visitedAt: string | null;
}

/** One turn instruction. `from`/`to` are indices into the route's geometry. */
export interface RouteStep {
  instruction: string;
  /** Maneuver code: 0 left, 1 right, 2 sharp left, 3 sharp right, 4 slight left, 5 slight right,
   * 6 straight, 7 enter roundabout, 8 exit roundabout, 9 u-turn, 10 arrive, 11 depart,
   * 12 keep left, 13 keep right. */
  type: number;
  name: string;
  distanceMeters: number;
  durationSeconds: number;
  from: number;
  to: number;
}

export interface RouteLeg {
  distanceMeters: number;
  durationSeconds: number;
  /** [latitude, longitude] pairs along the road. */
  geometry: [number, number][];
  steps: RouteStep[];
  provider: "openrouteservice" | "straight-line";
}

export interface PlannedPlace extends AssignedPlace {
  /** Distance and time from the previous stop (from the worker for the first one). */
  distanceMeters: number;
  durationSeconds: number;
}

export interface RoutePlan {
  /** True when planned by road distance, false when only straight lines were available. */
  roads: boolean;
  ordered: PlannedPlace[];
  next: { placeId: string; leg: RouteLeg } | null;
}

export type FieldSummary =
  | { active: false }
  | {
      active: true;
      distanceMeters: number;
      route: { latitude: number; longitude: number; timestamp: string }[];
      visits: FieldVisit[];
    };

/**
 * "Check in again": the same checks as a check-in (PIN, photo, location), sent after today's check-out. The server
 * reopens the same day and records the time away as a break. Never saved offline.
 */
export type ResumeScanRequest = Omit<ScanRequest, "action"> & { action: "RESUME" };
