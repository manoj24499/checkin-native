import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/api/services";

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
