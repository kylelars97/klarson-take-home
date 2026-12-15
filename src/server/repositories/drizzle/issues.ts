import { and, desc, eq, ilike, inArray, or, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { injectable } from "tsyringe";
import type { EventDto, EventType } from "../../../models/events.ts";
import type {
  CreateIssueInput,
  IssueDto,
  IssueFilters,
  IssueStatus,
  Severity,
} from "../../../models/issues.ts";
import type { JsonValue } from "@std/json/types";
import type { PageRequest, Paginated } from "../../../models/pagination.ts";
import type { PersonReference } from "../../../models/people.ts";
import { aircraft } from "../../../db/schema/aircraft.sql.ts";
import { issueAssignments, issueEvents, issues } from "../../../db/schema/issues.sql.ts";
import { people } from "../../../db/schema/people.sql.ts";
import type { PersistenceContext } from "../../libs/database.ts";
import type { IssueChanges, IssueRepository } from "../issues.ts";

interface IssueRow {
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
  observedAt: Date;
  scheduleStart: Date | null;
  scheduleEnd: Date | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

@injectable()
export class DrizzleIssueRepository implements IssueRepository {
  async list(
    context: PersistenceContext,
    filters: IssueFilters,
    page: PageRequest,
  ): Promise<Paginated<IssueDto>> {
    const conditions = buildIssueConditions(filters);
    const [countRow] = await context.tx
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(issues)
      .innerJoin(aircraft, eq(aircraft.id, issues.aircraftId))
      .where(and(...conditions));
    const total = countRow?.count ?? 0;
    const items = await this.load(context, conditions, page, filters.sort);
    return {
      items,
      pagination: {
        page: page.page,
        pageSize: page.pageSize,
        total,
        totalPages: Math.ceil(total / page.pageSize),
      },
    };
  }

  listAll(context: PersistenceContext, filters: IssueFilters): Promise<IssueDto[]> {
    return this.load(context, buildIssueConditions(filters), undefined, filters.sort);
  }

  async find(context: PersistenceContext, id: string): Promise<IssueDto | null> {
    const rows = await this.load(context, [eq(issues.id, id)]);
    return rows[0] ?? null;
  }

  async create(
    context: PersistenceContext,
    actorId: string,
    input: CreateIssueInput,
  ): Promise<IssueDto> {
    const [row] = await context.tx
      .insert(issues)
      .values({
        aircraftId: input.aircraftId,
        reporterId: actorId,
        title: input.title.trim(),
        description: input.description.trim(),
        component: input.component?.trim() || null,
        severity: input.severity,
        observedAt: new Date(input.observedAt),
      })
      .returning({ id: issues.id });
    if (!row) throw new Error("Issue insert returned no row");
    const created = await this.find(context, row.id);
    if (!created) throw new Error("Created issue could not be read");
    return created;
  }

  async update(
    context: PersistenceContext,
    id: string,
    changes: IssueChanges,
  ): Promise<IssueDto | null> {
    const [row] = await context.tx
      .update(issues)
      .set({
        title: changes.title.trim(),
        description: changes.description.trim(),
        component: changes.component?.trim() || null,
        severity: changes.severity,
        status: changes.status,
        scheduleStart: changes.scheduleStart ? new Date(changes.scheduleStart) : null,
        scheduleEnd: changes.scheduleEnd ? new Date(changes.scheduleEnd) : null,
        cancellationReason: changes.cancellationReason?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(issues.id, id))
      .returning({ id: issues.id });
    return row ? this.find(context, id) : null;
  }

  async setAssignments(
    context: PersistenceContext,
    actorId: string,
    issueId: string,
    mechanicIds: string[],
  ): Promise<void> {
    await context.tx.delete(issueAssignments).where(eq(issueAssignments.issueId, issueId));
    if (mechanicIds.length === 0) return;
    await context.tx.insert(issueAssignments).values(
      [...new Set(mechanicIds)].map((mechanicId) => ({ issueId, mechanicId, assignedBy: actorId })),
    );
  }

  async listEvents(context: PersistenceContext, id: string): Promise<EventDto[]> {
    const rows = await context.tx
      .select({
        id: issueEvents.id,
        eventType: issueEvents.eventType,
        payload: issueEvents.payload,
        createdAt: issueEvents.createdAt,
        actorId: people.id,
        actorName: people.name,
      })
      .from(issueEvents)
      .innerJoin(people, eq(people.id, issueEvents.actorId))
      .where(eq(issueEvents.issueId, id))
      .orderBy(issueEvents.createdAt);
    return rows.map((row) => ({
      id: row.id,
      actor: { id: row.actorId, name: row.actorName },
      eventType: row.eventType as EventType,
      payload: row.payload,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async appendEvent(
    context: PersistenceContext,
    actorId: string,
    issueId: string,
    eventType: EventType,
    payload: JsonValue,
  ): Promise<void> {
    await context.tx.insert(issueEvents).values({ issueId, actorId, eventType, payload });
  }

  private async load(
    context: PersistenceContext,
    conditions: SQL[],
    page?: PageRequest,
    sort?: "triage",
  ): Promise<IssueDto[]> {
    const query = context.tx
      .select({
        id: issues.id,
        aircraftId: issues.aircraftId,
        aircraftTailNumber: aircraft.tailNumber,
        reporterId: issues.reporterId,
        reporterName: people.name,
        title: issues.title,
        description: issues.description,
        component: issues.component,
        severity: issues.severity,
        status: issues.status,
        observedAt: issues.observedAt,
        scheduleStart: issues.scheduleStart,
        scheduleEnd: issues.scheduleEnd,
        cancellationReason: issues.cancellationReason,
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
      })
      .from(issues)
      .innerJoin(aircraft, eq(aircraft.id, issues.aircraftId))
      .innerJoin(people, eq(people.id, issues.reporterId))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(
        ...(sort === "triage"
          ? [
            sql`${issues.scheduleStart} IS NULL DESC`,
            sql`CASE ${issues.severity} WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END`,
            issues.observedAt,
          ]
          : [desc(issues.createdAt)]),
      );
    const rows: IssueRow[] = page
      ? await query.limit(page.pageSize).offset((page.page - 1) * page.pageSize)
      : await query;
    if (rows.length === 0) return [];
    const assignments = await loadAssignments(context, rows.map((row) => row.id));
    return rows.map((row) => ({
      ...row,
      observedAt: row.observedAt.toISOString(),
      scheduleStart: row.scheduleStart?.toISOString() ?? null,
      scheduleEnd: row.scheduleEnd?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      assignments: assignments.get(row.id) ?? [],
      serviceRecord: null,
    }));
  }
}

function buildIssueConditions(filters: IssueFilters): SQL[] {
  const conditions: SQL[] = [];
  if (filters.query) {
    const pattern = `%${filters.query}%`;
    const search = or(
      ilike(issues.title, pattern),
      ilike(issues.description, pattern),
      ilike(issues.component, pattern),
      ilike(aircraft.tailNumber, pattern),
    );
    if (search) conditions.push(search);
  }
  if (filters.status) conditions.push(eq(issues.status, filters.status));
  if (filters.statuses?.length) conditions.push(inArray(issues.status, filters.statuses));
  if (filters.severity) conditions.push(eq(issues.severity, filters.severity));
  if (filters.aircraftId) conditions.push(eq(issues.aircraftId, filters.aircraftId));
  if (filters.unscheduled) conditions.push(sql`${issues.scheduleStart} IS NULL`);
  if (filters.assigneeId) {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM issue_assignments filter_assignment WHERE filter_assignment.issue_id = ${issues.id} AND filter_assignment.mechanic_id = ${filters.assigneeId})`,
    );
  }
  return conditions;
}

async function loadAssignments(
  context: PersistenceContext,
  issueIds: string[],
): Promise<Map<string, PersonReference[]>> {
  const mechanics = alias(people, "assigned_person");
  const rows = await context.tx
    .select({ issueId: issueAssignments.issueId, id: mechanics.id, name: mechanics.name })
    .from(issueAssignments)
    .innerJoin(mechanics, eq(mechanics.id, issueAssignments.mechanicId))
    .where(inArray(issueAssignments.issueId, issueIds))
    .orderBy(mechanics.name);
  const grouped = new Map<string, PersonReference[]>();
  for (const row of rows) {
    const list = grouped.get(row.issueId) ?? [];
    list.push({ id: row.id, name: row.name });
    grouped.set(row.issueId, list);
  }
  return grouped;
}
