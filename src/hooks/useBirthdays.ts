import { useQuery } from "@tanstack/react-query";
import { employeeService } from "@/api/services";

/** The next few birthdays in the organization, for the dashboard. They change once a day at most. */
export function useBirthdays() {
  return useQuery({
    queryKey: ["birthdays"],
    queryFn: () => employeeService.getBirthdays(),
    staleTime: 10 * 60_000,
  });
}
