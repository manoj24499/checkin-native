import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  AttendanceHistoryPage,
  Birthday,
  ChangePinRequest,
  ChangePinResponse,
  EmployeeProfile,
  FaceEnrollResult,
} from "@/types";

export const employeeService = {
  /** The next few birthdays in the organization (day and month only). */
  getBirthdays() {
    return apiClient.get<{ birthdays: Birthday[] }>(endpoints.birthdays).then((r) => r.data.birthdays);
  },

  getProfile() {
    return apiClient.get<EmployeeProfile>(endpoints.me).then((r) => r.data);
  },

  // `photo` is a `data:image/jpeg;base64,...` URL, same convention as
  // ScanRequest's check-in photo. Not idempotent-guarded server-side — safe
  // to call again on retry (e.g. after a "no face detected" rejection).
  enrollFace(photo: string) {
    return apiClient.post<FaceEnrollResult>(endpoints.faceEnroll, { photo }).then((r) => r.data);
  },

  // "YYYY-MM-DD". Accepted once: a later change is the admin's to make.
  saveDateOfBirth(dateOfBirth: string) {
    return apiClient.post<{ ok: true }>(endpoints.dateOfBirth, { dateOfBirth }).then((r) => r.data);
  },

  // Department and role, accepted once: a later change is the admin's to make.
  saveWorkProfile(department: string, jobTitle: string) {
    return apiClient.post<{ ok: true }>(endpoints.workProfile, { department, jobTitle }).then((r) => r.data);
  },

  getAttendanceHistory(params?: { take?: number; cursor?: string }) {
    return apiClient
      .get<AttendanceHistoryPage>(endpoints.meAttendance, { params })
      .then((r) => r.data);
  },

  // Returns a fresh access/refresh token pair — the server invalidates every
  // token issued before the PIN change (see the backend's tokenVersion
  // mechanism), including this device's own previous pair, so the caller
  // must store these immediately or the very next request will 401.
  changePin(payload: ChangePinRequest) {
    // PIN hashing + the "is this PIN taken" check can be slow on the server — wait longer than the
    // default 15 s so a slow-but-successful change doesn't surface as a network error.
    return apiClient
      .post<ChangePinResponse>(endpoints.changePin, payload, { timeout: 60_000 })
      .then((r) => r.data);
  },

  registerPushToken(token: string) {
    return apiClient.post<{ success: true }>(endpoints.pushToken, { token }).then((r) => r.data);
  },

  // Persists the "Shift reminders" toggle server-side — the server is what
  // decides whether to actually push a reminder, so it needs to know the
  // employee's preference, not just the device's local one.
  updateShiftReminders(enabled: boolean) {
    return apiClient
      .patch<{ shiftRemindersEnabled: boolean }>(endpoints.me, { shiftRemindersEnabled: enabled })
      .then((r) => r.data);
  },

  // `photo` is a data URL, same convention as every other photo upload in
  // this app. Self-service only — see the backend's User.profilePhoto
  // schema comment.
  uploadProfilePhoto(photo: string) {
    return apiClient.post<{ success: true }>(endpoints.profilePhoto, { photo }).then((r) => r.data);
  },
};
