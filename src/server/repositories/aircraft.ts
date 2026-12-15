import type {
  AircraftDto,
  AircraftFilters,
  AircraftLifecycle,
  AircraftType,
  CreateAircraftInput,
} from "../../models/aircraft.ts";
import type { EventDto, EventType } from "../../models/events.ts";
import type { JsonValue } from "@std/json/types";
import type { PageRequest, Paginated } from "../../models/pagination.ts";
import type { PersistenceContext } from "../libs/database.ts";

export const AIRCRAFT_REPOSITORY = Symbol("AircraftRepository");

export interface AircraftChanges {
  tailNumber: string;
  type: AircraftType;
  make: string;
  model: string;
  year: number;
  lifecycle: AircraftLifecycle;
}

export interface AircraftRepository {
  list(
    context: PersistenceContext,
    filters: AircraftFilters,
    page: PageRequest,
  ): Promise<Paginated<AircraftDto>>;
  listAll(context: PersistenceContext, filters: AircraftFilters): Promise<AircraftDto[]>;
  find(context: PersistenceContext, id: string): Promise<AircraftDto | null>;
  create(context: PersistenceContext, input: CreateAircraftInput): Promise<AircraftDto>;
  update(
    context: PersistenceContext,
    id: string,
    changes: AircraftChanges,
  ): Promise<AircraftDto | null>;
  hasUnresolvedIssues(context: PersistenceContext, id: string): Promise<boolean>;
  listEvents(context: PersistenceContext, id: string): Promise<EventDto[]>;
  appendEvent(
    context: PersistenceContext,
    actorId: string,
    aircraftId: string,
    eventType: EventType,
    payload: JsonValue,
  ): Promise<void>;
}
