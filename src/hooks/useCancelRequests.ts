import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/api/services";

/** "I'm back": end a running approved permission early. Refreshes the permission list and the status (pause). */
export function useEndTimedPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; coords: { latitude: number; longitude: number; accuracy: number | null } | null }) =>
      attendanceService.endTimedPermission(v.id, v.coords),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["timed-permissions"] }),
        queryClient.invalidateQueries({ queryKey: ["attendance-status"] }),
      ]),
  });
}

/** Withdraw a permission (pending, or approved but not started yet). */
export function useCancelTimedPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attendanceService.cancelTimedPermission(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["timed-permissions"] }),
  });
}

/** Withdraw an overtime request that hasn't been closed out at check-out. */
export function useCancelOvertime() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attendanceService.cancelOvertime(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["overtime-requests"] }),
  });
}
