import { z } from "zod";
import type {
  AircraftDetailDto,
  AircraftDto,
  AircraftFilters,
  CreateAircraftInput,
  UpdateAircraftInput,
} from "../../models/aircraft.ts";
import { ERROR_CODES } from "../../models/api.ts";
import type { ErrorCode } from "../../models/api.ts";
import type {
  CancelIssueInput,
  CreateIssueInput,
  IssueDetailDto,
  IssueDto,
  IssueFilters,
  ResolveIssueInput,
  ScheduleInput,
  UpdateIssueInput,
} from "../../models/issues.ts";
import type {
  CreatePersonInput,
  PersonDto,
  PersonFilters,
  ProfileDto,
  UpdatePersonInput,
  UpdateProfileInput,
} from "../../models/people.ts";
import type { PageQuery, Paginated } from "../../models/pagination.ts";
import type {
  CalendarRange,
  CalendarWindowDto,
  DashboardDto,
  DashboardQuery,
} from "../../models/reporting.ts";
import type {
  CreatePartInput,
  ReplacedPartDto,
  ServiceRecordDto,
  UpdatePartInput,
  UpdateServiceRecordInput,
} from "../../models/service-records.ts";

const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.record(z.string()).optional(),
  }),
});

export type ApiErrorCode = ErrorCode | "NETWORK_ERROR";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: Record<string, string> | undefined;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  signal?: AbortSignal;
}

type QueryValue = string | number | boolean | null | undefined;

function toQueryString(entries: [string, QueryValue][]): string {
  const params = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  const init: RequestInit = {
    method: options.method ?? "GET",
    headers,
    credentials: "same-origin",
  };
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    init.body = JSON.stringify(options.body);
  }
  if (options.signal) init.signal = options.signal;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the server. Check your connection and try again.",
    );
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text.length > 0) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw readApiError(response.status, payload);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return payload as T;
}

function readApiError(status: number, payload: unknown): ApiError {
  const parsed = apiErrorBodySchema.safeParse(payload);
  if (parsed.success) {
    const { code, message, details } = parsed.data.error;
    return new ApiError(status, code, message, details);
  }
  return new ApiError(status, "INTERNAL_ERROR", `Request failed with status ${status}.`);
}

function aircraftQuery(filters: AircraftFilters, page: PageQuery): string {
  return toQueryString([
    ["query", filters.query],
    ["flightStatus", filters.flightStatus],
    ["lifecycle", filters.lifecycle],
    ["page", page.page === undefined ? undefined : String(page.page)],
    ["pageSize", page.pageSize === undefined ? undefined : String(page.pageSize)],
  ]);
}

function issueQuery(filters: IssueFilters, page: PageQuery): string {
  return toQueryString([
    ["query", filters.query],
    ["status", filters.status],
    ["severity", filters.severity],
    ["aircraftId", filters.aircraftId],
    ["assigneeId", filters.assigneeId],
    ["unscheduled", filters.unscheduled === undefined ? undefined : String(filters.unscheduled)],
    ["page", page.page === undefined ? undefined : String(page.page)],
    ["pageSize", page.pageSize === undefined ? undefined : String(page.pageSize)],
  ]);
}

function peopleQuery(filters: PersonFilters, page: PageQuery): string {
  return toQueryString([
    ["query", filters.query],
    ["role", filters.role],
    ["active", filters.active === undefined ? undefined : String(filters.active)],
    ["page", page.page === undefined ? undefined : String(page.page)],
    ["pageSize", page.pageSize === undefined ? undefined : String(page.pageSize)],
  ]);
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}

export const api = {
  getProfile: () => request<ProfileDto>("/profile"),
  updateProfile: (input: UpdateProfileInput) =>
    request<ProfileDto>("/profile", { method: "PATCH", body: input }),

  getDashboard: (query: DashboardQuery = { aircraft: {}, triage: {} }) =>
    request<DashboardDto>(
      `/dashboard${
        toQueryString([
          [
            "aircraftPage",
            query.aircraft.page === undefined ? undefined : String(query.aircraft.page),
          ],
          [
            "aircraftPageSize",
            query.aircraft.pageSize === undefined ? undefined : String(query.aircraft.pageSize),
          ],
          ["triagePage", query.triage.page === undefined ? undefined : String(query.triage.page)],
          [
            "triagePageSize",
            query.triage.pageSize === undefined ? undefined : String(query.triage.pageSize),
          ],
        ])
      }`,
    ),
  getCalendar: (range: CalendarRange) =>
    request<CalendarWindowDto[]>(
      `/calendar${toQueryString([["from", range.from], ["to", range.to]])}`,
    ),

  listAircraft: (filters: AircraftFilters = {}, page: PageQuery = {}) =>
    request<Paginated<AircraftDto>>(`/aircraft${aircraftQuery(filters, page)}`),
  createAircraft: (input: CreateAircraftInput) =>
    request<AircraftDto>("/aircraft", { method: "POST", body: input }),
  getAircraft: (aircraftId: string) => request<AircraftDto>(`/aircraft/${aircraftId}`),
  getAircraftHistory: (aircraftId: string) =>
    request<AircraftDetailDto>(`/aircraft/${aircraftId}/history`),
  updateAircraft: (aircraftId: string, input: UpdateAircraftInput) =>
    request<AircraftDto>(`/aircraft/${aircraftId}`, { method: "PATCH", body: input }),

  listIssues: (filters: IssueFilters = {}, page: PageQuery = {}) =>
    request<Paginated<IssueDto>>(`/issues${issueQuery(filters, page)}`),
  createIssue: (input: CreateIssueInput) =>
    request<IssueDto>("/issues", { method: "POST", body: input }),
  getIssue: (issueId: string) => request<IssueDto>(`/issues/${issueId}`),
  getIssueDetail: (issueId: string) => request<IssueDetailDto>(`/issues/${issueId}/detail`),
  updateIssue: (issueId: string, input: UpdateIssueInput) =>
    request<IssueDto>(`/issues/${issueId}`, { method: "PATCH", body: input }),
  setSchedule: (issueId: string, input: ScheduleInput) =>
    request<IssueDto>(`/issues/${issueId}/schedule`, { method: "PUT", body: input }),
  removeSchedule: (issueId: string) =>
    request<IssueDto>(`/issues/${issueId}/schedule`, { method: "DELETE" }),
  setAssignments: (issueId: string, mechanicIds: string[]) =>
    request<IssueDto>(`/issues/${issueId}/assignments`, {
      method: "PUT",
      body: { mechanicIds },
    }),
  startIssue: (issueId: string) =>
    request<IssueDto>(`/issues/${issueId}/start`, { method: "POST" }),
  cancelIssue: (issueId: string, input: CancelIssueInput) =>
    request<IssueDto>(`/issues/${issueId}/cancel`, { method: "POST", body: input }),
  reopenIssue: (issueId: string) =>
    request<IssueDto>(`/issues/${issueId}/reopen`, { method: "POST" }),
  resolveIssue: (issueId: string, input: ResolveIssueInput) =>
    request<IssueDto>(`/issues/${issueId}/resolve`, { method: "POST", body: input }),

  updateServiceRecord: (issueId: string, input: UpdateServiceRecordInput) =>
    request<ServiceRecordDto>(`/issues/${issueId}/service-record`, {
      method: "PATCH",
      body: input,
    }),
  addPart: (issueId: string, input: CreatePartInput) =>
    request<ReplacedPartDto>(`/issues/${issueId}/service-record/parts`, {
      method: "POST",
      body: input,
    }),
  updatePart: (issueId: string, partId: string, input: UpdatePartInput) =>
    request<ReplacedPartDto>(`/issues/${issueId}/service-record/parts/${partId}`, {
      method: "PATCH",
      body: input,
    }),
  deletePart: (issueId: string, partId: string) =>
    request<void>(`/issues/${issueId}/service-record/parts/${partId}`, {
      method: "DELETE",
    }),

  listPeople: (filters: PersonFilters = {}, page: PageQuery = {}) =>
    request<Paginated<PersonDto>>(`/people${peopleQuery(filters, page)}`),
  createPerson: (input: CreatePersonInput) =>
    request<PersonDto>("/people", { method: "POST", body: input }),
  updatePerson: (personId: string, input: UpdatePersonInput) =>
    request<PersonDto>(`/people/${personId}`, { method: "PATCH", body: input }),
};
