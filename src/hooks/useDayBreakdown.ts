import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "@/api/services";

/** Permissions and overtime per work day (GET /api/mobile/me/day-breakdown), for History's day breakdown. */
export function useDayBreakdown(days = 400) {
  return useQuery({
    queryKey: ["day-breakdown", days],
    queryFn: () => attendanceService.getDayBreakdown(days),
    staleTime: 60_000,
  });
}
