import type { EventDto } from "./events.ts";
import type { PersonReference } from "./people.ts";
import type { ServiceRecordDto } from "./service-records.ts";

export const SEVERITIES = ["low", "medium", "high"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const ISSUE_STATUSES = [
  "reported",
  "scheduled",
  "in_progress",
  "resolved",
  "cancelled",
] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export interface IssueDto {
  id: string;
  aircraftId: string;
  aircraftTailNumber: string;
  reporterId: string;
  reporterName: string;
  title: string;
  description: string;
  component: string | null;
  severity: Severity;
  status: IssueStatus;
  observedAt: string;
  scheduleStart: string | null;
  scheduleEnd: string | null;
  cancellationReason: string | null;
  assignments: PersonReference[];
  serviceRecord: ServiceRecordDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface IssueDetailDto {
  issue: IssueDto;
  serviceRecords: ServiceRecordDto[];
  events: EventDto[];
}

export interface IssueFilters {
  query?: string | undefined;
  status?: IssueStatus | undefined;
  statuses?: IssueStatus[] | undefined;
  sort?: "triage" | undefined;
  severity?: Severity | undefined;
  aircraftId?: string | undefined;
  assigneeId?: string | undefined;
  unscheduled?: boolean | undefined;
}

export interface CreateIssueInput {
  aircraftId: string;
  title: string;
  description: string;
  component?: string | null | undefined;
  severity: Severity;
  observedAt: string;
}

export interface UpdateIssueInput {
  title?: string | undefined;
  description?: string | undefined;
  component?: string | null | undefined;
  severity?: Severity | undefined;
}

export interface ScheduleInput {
  start: string;
  end: string;
}

export interface AssignmentsInput {
  mechanicIds: string[];
}

export interface CancelIssueInput {
  reason: string;
}

export interface ResolveIssueInput {
  workSummary: string;
}
