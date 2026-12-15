import { and, eq, ilike, or, type SQL, sql } from "drizzle-orm";
import { injectable } from "tsyringe";
import type {
  AircraftDto,
  AircraftFilters,
  AircraftLifecycle,
  AircraftType,
  CreateAircraftInput,
} from "../../../models/aircraft.ts";
import type { EventDto, EventType } from "../../../models/events.ts";
import type { JsonValue } from "@std/json/types";
import type { PageRequest, Paginated } from "../../../models/pagination.ts";
import { aircraft, aircraftEvents } from "../../../db/schema/aircraft.sql.ts";
import { issues } from "../../../db/schema/issues.sql.ts";
import { people } from "../../../db/schema/people.sql.ts";
import type { PersistenceContext } from "../../libs/database.ts";
import { deriveFlightStatus } from "../../services/libs/airworthiness.ts";
import type { AircraftChanges, AircraftRepository } from "../aircraft.ts";

@injectable()
export class DrizzleAircraftRepository implements AircraftRepository {
  async list(
    context: PersistenceContext,
    filters: AircraftFilters,
    page: PageRequest,
  ): Promise<Paginated<AircraftDto>> {
    const result = await loadAircraft(context, filters, page);
    return {
      items: result.items,
      pagination: {
        page: page.page,
        pageSize: page.pageSize,
        total: result.total,
        totalPages: Math.ceil(result.total / page.pageSize),
      },
    };
  }

  async listAll(context: PersistenceContext, filters: AircraftFilters): Promise<AircraftDto[]> {
    return (await loadAircraft(context, filters)).items;
  }

  async find(context: PersistenceContext, id: string): Promise<AircraftDto | null> {
    const result = await loadAircraft(context, {}, undefined, id);
    return result.items[0] ?? null;
  }

  async create(context: PersistenceContext, input: CreateAircraftInput): Promise<AircraftDto> {
    const [row] = await context.tx
      .insert(aircraft)
      .values({
        tailNumber: input.tailNumber.trim().toUpperCase(),
        type: input.type,
        make: input.make.trim(),
        model: input.model.trim(),
        year: input.year,
      })
      .returning({ id: aircraft.id });
    if (!row) throw new Error("Aircraft insert returned no row");
    const created = await this.find(context, row.id);
    if (!created) throw new Error("Created aircraft could not be read");
    return created;
  }

  async update(
    context: PersistenceContext,
    id: string,
    changes: AircraftChanges,
  ): Promise<AircraftDto | null> {
    const [updated] = await context.tx
      .update(aircraft)
      .set({
        tailNumber: changes.tailNumber.trim().toUpperCase(),
        type: changes.type,
        make: changes.make.trim(),
        model: changes.model.trim(),
        year: changes.year,
        lifecycle: changes.lifecycle,
        updatedAt: new Date(),
      })
      .where(eq(aircraft.id, id))
      .returning({ id: aircraft.id });
    return updated ? this.find(context, updated.id) : null;
  }

  async hasUnresolvedIssues(context: PersistenceContext, id: string): Promise<boolean> {
    const [row] = await context.tx
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(issues)
      .where(
        and(
          eq(issues.aircraftId, id),
          sql`${issues.status} IN ('reported', 'scheduled', 'in_progress')`,
        ),
      );
    return (row?.count ?? 0) > 0;
  }

  async listEvents(context: PersistenceContext, id: string): Promise<EventDto[]> {
    const rows = await context.tx
      .select({
        id: aircraftEvents.id,
        eventType: aircraftEvents.eventType,
        payload: aircraftEvents.payload,
        createdAt: aircraftEvents.createdAt,
        actorId: people.id,
        actorName: people.name,
      })
      .from(aircraftEvents)
      .innerJoin(people, eq(people.id, aircraftEvents.actorId))
      .where(eq(aircraftEvents.aircraftId, id))
      .orderBy(aircraftEvents.createdAt);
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
    aircraftId: string,
    eventType: EventType,
    payload: JsonValue,
  ): Promise<void> {
    await context.tx.insert(aircraftEvents).values({ aircraftId, actorId, eventType, payload });
  }
}

interface AircraftAggregate {
  id: string;
  tailNumber: string;
  type: AircraftType;
  make: string;
  model: string;
  year: number;
  lifecycle: AircraftLifecycle;
  createdAt: Date;
  updatedAt: Date;
  openIssueCount: number;
  highOpenCount: number;
  inProgressCount: number;
}

async function loadAircraft(
  context: PersistenceContext,
  filters: AircraftFilters,
  page?: PageRequest,
  id?: string,
): Promise<{ items: AircraftDto[]; total: number }> {
  const conditions: SQL[] = [];
  if (filters.query) {
    const query = `%${filters.query}%`;
    const search = or(
      ilike(aircraft.tailNumber, query),
      ilike(aircraft.make, query),
      ilike(aircraft.model, query),
    );
    if (search) conditions.push(search);
  }
  if (filters.lifecycle) conditions.push(eq(aircraft.lifecycle, filters.lifecycle));
  if (id) conditions.push(eq(aircraft.id, id));
  const aggregates = context.tx
    .select({
      id: aircraft.id,
      tailNumber: aircraft.tailNumber,
      type: aircraft.type,
      make: aircraft.make,
      model: aircraft.model,
      year: aircraft.year,
      lifecycle: aircraft.lifecycle,
      createdAt: aircraft.createdAt,
      updatedAt: aircraft.updatedAt,
      openIssueCount: sql<
        number
      >`count(${issues.id}) FILTER (WHERE ${issues.status} IN ('reported', 'scheduled', 'in_progress'))`
        .mapWith(Number)
        .as("open_issue_count"),
      highOpenCount: sql<
        number
      >`count(${issues.id}) FILTER (WHERE ${issues.status} IN ('reported', 'scheduled', 'in_progress') AND ${issues.severity} = 'high')`
        .mapWith(Number)
        .as("high_open_count"),
      inProgressCount: sql<
        number
      >`count(${issues.id}) FILTER (WHERE ${issues.status} = 'in_progress')`.mapWith(Number)
        .as("in_progress_count"),
    })
    .from(aircraft)
    .leftJoin(issues, eq(issues.aircraftId, aircraft.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(aircraft.id)
    .as("aircraft_aggregates");
  const flightFilters: SQL[] = [];
  if (filters.flightStatus === "grounded") {
    flightFilters.push(sql`${aggregates.highOpenCount} > 0`);
  }
  if (filters.flightStatus === "cleared_to_fly") {
    flightFilters.push(
      sql`${aggregates.highOpenCount} = 0 AND ${aggregates.inProgressCount} = 0`,
    );
  }
  if (filters.flightStatus === "maintenance") {
    flightFilters.push(
      sql`${aggregates.highOpenCount} = 0 AND ${aggregates.inProgressCount} > 0`,
    );
  }
  const where = flightFilters.length ? and(...flightFilters) : undefined;
  const baseQuery = context.tx
    .select({
      id: aggregates.id,
      tailNumber: aggregates.tailNumber,
      type: aggregates.type,
      make: aggregates.make,
      model: aggregates.model,
      year: aggregates.year,
      lifecycle: aggregates.lifecycle,
      createdAt: aggregates.createdAt,
      updatedAt: aggregates.updatedAt,
      openIssueCount: aggregates.openIssueCount,
      highOpenCount: aggregates.highOpenCount,
      inProgressCount: aggregates.inProgressCount,
    })
    .from(aggregates)
    .where(where)
    .orderBy(aggregates.tailNumber);
  const rows: AircraftAggregate[] = page
    ? await baseQuery.limit(page.pageSize).offset((page.page - 1) * page.pageSize)
    : await baseQuery;
  const [countRow] = await context.tx
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(aggregates)
    .where(where);
  const total = countRow?.count ?? 0;
  const items = rows.map((row) => ({
    id: row.id,
    tailNumber: row.tailNumber,
    type: row.type,
    make: row.make,
    model: row.model,
    year: row.year,
    lifecycle: row.lifecycle,
    flightStatus: deriveFlightStatus(row.highOpenCount, row.inProgressCount),
    openIssueCount: row.openIssueCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
  return { items, total };
}
