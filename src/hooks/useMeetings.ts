import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/api/services";
import type { MeetingInput } from "@/types";

const KEY = ["meetings"];

/** The caller's meetings outside shift hours (last 7 days and everything ahead). */
export function useMeetings(enabled = true) {
  return useQuery({
    queryKey: KEY,
    queryFn: () => attendanceService.getMeetings(),
    enabled,
    staleTime: 15_000,
  });
}

/**
 * Approved meetings from the last `days` days that add time to a day's worked hours, for the History screen,
 * the weekly chart and Home's recent days (see groupAttendanceByDay). Empty on servers older than 12 Dec 2026.
 */
export function useMeetingCredits(days = 400) {
  return useQuery({
    queryKey: [...KEY, "credits", days],
    queryFn: () => attendanceService.getMeetings(days),
    select: (meetings) => meetings.filter((m) => m.status === "APPROVED" && !!m.workDay && (m.creditMs ?? 0) > 0),
    staleTime: 60_000,
  });
}

export function useAddMeeting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: MeetingInput) => attendanceService.addMeeting(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCancelMeeting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attendanceService.cancelMeeting(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
