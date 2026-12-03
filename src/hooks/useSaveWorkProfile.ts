import { useMutation } from "@tanstack/react-query";
import { employeeService } from "@/api/services";

/** Saves the employee's department and role once, from the first-run prompt. */
export function useSaveWorkProfile() {
  return useMutation({
    mutationFn: (v: { department: string; jobTitle: string }) => employeeService.saveWorkProfile(v.department, v.jobTitle),
  });
}
