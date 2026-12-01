import { useMutation } from "@tanstack/react-query";
import { employeeService } from "@/api/services";

/** Saves the employee's date of birth ("YYYY-MM-DD") once, from the first-run prompt. */
export function useSaveDateOfBirth() {
  return useMutation({
    mutationFn: (dateOfBirth: string) => employeeService.saveDateOfBirth(dateOfBirth),
  });
}
