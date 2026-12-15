import type { IssueStatus } from "../../models/issues.ts";
import type { Role } from "../../models/people.ts";

export function isOpenStatus(status: IssueStatus): boolean {
  return status === "reported" || status === "scheduled" || status === "in_progress";
}

export function canManageIssues(role: Role): boolean {
  return role === "service_manager";
}

export function canRepair(role: Role): boolean {
  return role === "mechanic" || role === "service_manager";
}

export interface AssignmentLike {
  assignments: { id: string }[];
}

export function isAssignedTo(issue: AssignmentLike, personId: string): boolean {
  return issue.assignments.some((person) => person.id === personId);
}

export type IssueEditAccess = "full" | "component" | "none";

export function issueEditAccess(
  role: Role,
  personId: string,
  issue: AssignmentLike & { status: IssueStatus },
): IssueEditAccess {
  if (!isOpenStatus(issue.status)) return "none";
  if (role === "service_manager") return "full";
  if (role === "mechanic" && isAssignedTo(issue, personId)) return "component";
  return "none";
}

export function canEditDraft(
  role: Role,
  personId: string,
  issue: AssignmentLike & { status: IssueStatus },
): boolean {
  if (issue.status !== "in_progress") return false;
  return role === "service_manager" || (role === "mechanic" && isAssignedTo(issue, personId));
}

export function canStartIssue(
  role: Role,
  personId: string,
  issue: AssignmentLike & { status: IssueStatus },
): boolean {
  if (issue.status !== "scheduled" || !canRepair(role)) return false;
  return role === "service_manager" || isAssignedTo(issue, personId);
}

export function canResolveIssue(role: Role, issue: { status: IssueStatus }): boolean {
  return issue.status === "in_progress" && canRepair(role);
}

export function canCancelIssue(role: Role, issue: { status: IssueStatus }): boolean {
  return isOpenStatus(issue.status) && role === "service_manager";
}

export function canReopenIssue(role: Role, issue: { status: IssueStatus }): boolean {
  return issue.status === "resolved" && role === "service_manager";
}
