import type { AircraftDto } from "./aircraft.ts";
import type { IssueDto, IssueStatus, Severity } from "./issues.ts";
import type { PageQuery, Paginated } from "./pagination.ts";

export interface DashboardCounts {
  totalActiveAircraft: number;
  cleared: number;
  grounded: number;
  maintenance: number;
  unresolvedIssues: number;
}

export interface DashboardDto {
  counts: DashboardCounts;
  aircraft: Paginated<AircraftDto>;
  triage: Paginated<IssueDto>;
}

export interface DashboardQuery {
  aircraft: PageQuery;
  triage: PageQuery;
}

export interface CalendarWindowDto {
  issueId: string;
  title: string;
  aircraftId: string;
  aircraftTailNumber: string;
  severity: Severity;
  status: IssueStatus;
  scheduleStart: string;
  scheduleEnd: string;
}

export interface CalendarRange {
  from: string;
  to: string;
}
