export type Role = "ADMIN" | "EMPLOYEE";
// FIELD employees are never geofenced — they can check in from anywhere.
// HYBRID employees split the day between the office and home (with TRANSIT
// segments in between) — geofenced against whichever of the two they're at.
export type WorkMode = "OFFICE" | "WFH" | "FIELD" | "HYBRID";

export interface EmployeeSummary {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  role: Role;
  workMode: WorkMode;
  // False until this employee's face is enrolled with the face-verification
  // service — see /api/mobile/me/face-enroll. Gates the mandatory
  // first-login selfie screen in RootNavigator.
  faceVerificationEnabled: boolean;
  // Admin escape hatch for that same gate (see FaceEnrollmentScreen) — an
  // employee stuck there (bad camera, policy exemption, ...) can be let
  // through by an admin without actually turning on check-in enforcement
  // for someone who was never enrolled. Set from the employee's profile
  // page in the admin app, not by this app.
  faceVerificationExempt: boolean;
  // Self-service only (see the backend's User.profilePhoto schema comment —
  // no admin upload path exists). Drives whether ProfileScreen fetches the
  // actual photo (GET /api/mobile/me/profile-photo) or falls back to
  // initials. Optional (not `boolean`) because /api/mobile/login's response
  // — the partial profile authStore's login() briefly stores before its own
  // immediate refreshProfile() call backfills the real one — doesn't
  // include it either; treated the same as false until then.
  hasProfilePhoto?: boolean;
  // True until the employee has given their date of birth (the app then shows a one-time prompt). Optional: older
  // backends don't send it, which reads as "nothing to ask".
  needsDateOfBirth?: boolean;
  // Same for department and role, asked after the date of birth.
  needsWorkProfile?: boolean;
  department?: string | null;
  jobTitle?: string | null;
}

export interface EmployeeProfile extends EmployeeSummary {
  homeLatitude: number | null;
  homeLongitude: number | null;
  homeRadiusMeters: number;
  /** Optional second home (Work-from-home employees). */
  home2Latitude?: number | null;
  home2Longitude?: number | null;
  home2RadiusMeters?: number;
}

/** Response shape of POST /api/mobile/me/face-enroll — see lib/faceVerify.ts
 * (backend) for what each status means. */
export type FaceEnrollResult =
  | { status: "enrolled" }
  | { status: "failed"; message?: string }
  | { status: "unavailable"; message?: string };

/** One upcoming birthday in the organization (day and month only; the year is never sent). */
export interface Birthday {
  id: string;
  name: string;
  initials: string;
  /** "12 Dec" */
  dateLabel: string;
  /** 0 = today. */
  inDays: number;
  isYou: boolean;
}
