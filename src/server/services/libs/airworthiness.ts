import type { FlightStatus } from "../../../models/aircraft.ts";
import type { IssueStatus } from "../../../models/issues.ts";

export const UNRESOLVED_STATUSES: IssueStatus[] = ["reported", "scheduled", "in_progress"];

export function isUnresolved(status: IssueStatus): boolean {
  return UNRESOLVED_STATUSES.includes(status);
}

export function deriveFlightStatus(highOpenIssues: number, inProgressIssues: number): FlightStatus {
  if (highOpenIssues > 0) return "grounded";
  if (inProgressIssues > 0) return "maintenance";
  return "cleared_to_fly";
}

export function sortTriage<
  T extends { scheduleStart: string | null; severity: string; observedAt: string },
>(
  issues: T[],
): T[] {
  const severityRank: Record<string, number> = { high: 0, medium: 1, low: 2 };
  return [...issues].sort((left, right) => {
    const scheduleDifference = scheduleRank(left.scheduleStart) - scheduleRank(right.scheduleStart);
    const severityDifference = (severityRank[left.severity] ?? 9) -
      (severityRank[right.severity] ?? 9);
    return scheduleDifference || severityDifference ||
      Date.parse(left.observedAt) - Date.parse(right.observedAt);
  });
}

function scheduleRank(scheduleStart: string | null): number {
  return scheduleStart === null ? 0 : 1;
}
