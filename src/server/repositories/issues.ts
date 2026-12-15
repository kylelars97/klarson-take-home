import type { EventDto, EventType } from "../../models/events.ts";
import type {
  CreateIssueInput,
  IssueDto,
  IssueFilters,
  IssueStatus,
  Severity,
} from "../../models/issues.ts";
import type { JsonValue } from "@std/json/types";
import type { PageRequest, Paginated } from "../../models/pagination.ts";
import type { PersistenceContext } from "../libs/database.ts";

export const ISSUE_REPOSITORY = Symbol("IssueRepository");

export interface IssueChanges {
  title: string;
  description: string;
  component: string | null;
  severity: Severity;
  status: IssueStatus;
  scheduleStart: string | null;
  scheduleEnd: string | null;
  cancellationReason: string | null;
}

export interface IssueRepository {
  list(
    context: PersistenceContext,
    filters: IssueFilters,
    page: PageRequest,
  ): Promise<Paginated<IssueDto>>;
  listAll(context: PersistenceContext, filters: IssueFilters): Promise<IssueDto[]>;
  find(context: PersistenceContext, id: string): Promise<IssueDto | null>;
  create(context: PersistenceContext, actorId: string, input: CreateIssueInput): Promise<IssueDto>;
  update(context: PersistenceContext, id: string, changes: IssueChanges): Promise<IssueDto | null>;
  setAssignments(
    context: PersistenceContext,
    actorId: string,
    issueId: string,
    mechanicIds: string[],
  ): Promise<void>;
  listEvents(context: PersistenceContext, id: string): Promise<EventDto[]>;
  appendEvent(
    context: PersistenceContext,
    actorId: string,
    issueId: string,
    eventType: EventType,
    payload: JsonValue,
  ): Promise<void>;
}
