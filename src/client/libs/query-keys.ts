import type { AircraftFilters } from "../../models/aircraft.ts";
import type { IssueFilters } from "../../models/issues.ts";
import type { PageQuery } from "../../models/pagination.ts";
import type { PersonFilters } from "../../models/people.ts";
import type { DashboardQuery } from "../../models/reporting.ts";

export const queryKeys = {
  profile: ["profile"] as const,
  dashboard: ["dashboard"] as const,
  dashboardView: (query: DashboardQuery) => ["dashboard", query] as const,
  aircraftList: (filters: AircraftFilters, page: PageQuery) =>
    ["aircraft", "list", filters, page] as const,
  aircraftDetail: (aircraftId: string) => ["aircraft", "detail", aircraftId] as const,
  issueList: (filters: IssueFilters, page: PageQuery) => ["issues", "list", filters, page] as const,
  issueDetail: (issueId: string) => ["issues", "detail", issueId] as const,
  calendar: (from: string, to: string) => ["calendar", from, to] as const,
  peopleList: (filters: PersonFilters, page: PageQuery) =>
    ["people", "list", filters, page] as const,
};
