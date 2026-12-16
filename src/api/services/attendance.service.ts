import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  KioskStatus,
  Meeting,
  MeetingInput,
  OvertimeRequest,
  OvertimeRequestInput,
  ResumeScanRequest,
  ScanRequest,
  ScanResult,
  TimedPermission,
  TimedPermissionRequest,
  DayBreakdownExtras,
} from "@/types";

export const attendanceService = {
  /** Pre-check used to drive the dashboard/check-in UI — no PIN required. */
  getStatus(employeeCode: string) {
    return apiClient
      .get<KioskStatus>(endpoints.kioskStatus, { params: { employeeCode } })
      .then((r) => r.data);
  },

  /** The one true check-in/check-out call — same endpoint the kiosk uses. */
  scan(payload: ScanRequest | ResumeScanRequest) {
    // Check-in/out does PIN hashing, face verification and photo upload server-side. Giving up at the default
    // 15 s while the server is still working is how a check-in gets recorded yet looks "failed" on the phone
    // (and is then queued as an offline duplicate), so wait much longer.
    // `X-Client-Action` records HOW this was done for the admin's audit log: the slide-to-confirm button, or an
    // earlier offline attempt being sent now.
    return apiClient
      .post<ScanResult>(endpoints.kioskScan, payload, {
        timeout: 60_000,
        headers: { "X-Client-Action": payload.offline ? "OFFLINE_SYNC" : "SLIDE_TO_CONFIRM" },
      })
      .then((r) => r.data);
  },

  /** Today's timed-permission requests for the caller's active check-in. */
  getTimedPermissions() {
    return apiClient
      .get<{ permissions: TimedPermission[] }>(endpoints.timedPermission)
      .then((r) => r.data.permissions);
  },

  /** Asks for a pause window; it only pauses work once an admin approves it. */
  requestTimedPermission(payload: TimedPermissionRequest) {
    return apiClient.post<TimedPermission>(endpoints.timedPermission, payload).then((r) => r.data);
  },

  /** Today's overtime request for the caller's active check-in, if any. */
  getOvertimeRequests() {
    return apiClient.get<{ requests: OvertimeRequest[] }>(endpoints.overtime).then((r) => r.data.requests);
  },

  /** Withdraws a pending permission, or an approved one that hasn't started yet. */
  cancelTimedPermission(id: string) {
    return apiClient.delete(endpoints.timedPermissionItem(id)).then(() => undefined);
  },

  /** Permissions and overtime per work day for the last `days` days (History's day breakdown). */
  getDayBreakdown(days = 400) {
    return apiClient.get<DayBreakdownExtras>(endpoints.dayBreakdown, { params: { days } }).then((r) => r.data);
  },

  /** "I'm back": ends a running approved permission now. The server checks the position against the work area
   * (not needed for field workers, or hybrid while travelling). */
  endTimedPermission(id: string, coords: { latitude: number; longitude: number; accuracy: number | null } | null) {
    return apiClient.post<{ ok: true; endedAt: string }>(endpoints.timedPermissionEnd(id), coords ?? {}).then((r) => r.data);
  },

  /** Withdraws an overtime request that hasn't been closed out at check-out yet. */
  cancelOvertime(id: string) {
    return apiClient.delete(endpoints.overtimeItem(id)).then(() => undefined);
  },

  /** Self-declared, takes effect immediately — see the type's own comment. */
  requestOvertime(payload: OvertimeRequestInput) {
    return apiClient.post<OvertimeRequest>(endpoints.overtime, payload).then((r) => r.data);
  },

  /** Meetings the caller added outside their shift: the last 7 days and everything ahead. */
  getMeetings(days?: number) {
    return apiClient
      .get<{ meetings: Meeting[] }>(endpoints.meetings, days ? { params: { days } } : undefined)
      .then((r) => r.data.meetings);
  },

  /** Adds a meeting before or after the shift. It waits for the admin's approval, then counts as worked hours. */
  addMeeting(payload: MeetingInput) {
    return apiClient.post<Meeting>(endpoints.meetings, payload).then((r) => r.data);
  },

  cancelMeeting(id: string) {
    return apiClient.delete(endpoints.meeting(id)).then(() => undefined);
  },
};
