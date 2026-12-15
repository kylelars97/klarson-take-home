import { inject, injectable } from "tsyringe";
import type { ActorContext } from "../../models/actor.ts";
import type {
  AircraftDetailDto,
  AircraftDto,
  AircraftFilters,
  AircraftLifecycle,
  CreateAircraftInput,
  UpdateAircraftInput,
} from "../../models/aircraft.ts";
import type { EventType } from "../../models/events.ts";
import type { JsonValue } from "@std/json/types";
import type { PageQuery, Paginated } from "../../models/pagination.ts";
import { type PersistenceContext, UNIT_OF_WORK, type UnitOfWork } from "../libs/database.ts";
import { NotFoundError, RetirementBlockedError, UniqueConflictError } from "../libs/errors.ts";
import {
  AIRCRAFT_REPOSITORY,
  type AircraftChanges,
  type AircraftRepository,
} from "../repositories/aircraft.ts";
import { ISSUE_REPOSITORY, type IssueRepository } from "../repositories/issues.ts";
import {
  SERVICE_RECORD_REPOSITORY,
  type ServiceRecordRepository,
} from "../repositories/service-records.ts";
import { assertServiceManager } from "./libs/authorization.ts";
import { requireAircraftYear, requireText } from "./libs/input-validation.ts";
import { toPageRequest } from "./libs/pagination.ts";

export const AIRCRAFT_SERVICE = Symbol("AircraftService");

export interface AircraftServiceContract {
  list(
    actor: ActorContext,
    filters: AircraftFilters,
    page: PageQuery,
  ): Promise<Paginated<AircraftDto>>;
  get(actor: ActorContext, id: string): Promise<AircraftDto>;
  detail(actor: ActorContext, id: string): Promise<AircraftDetailDto>;
  create(actor: ActorContext, input: CreateAircraftInput): Promise<AircraftDto>;
  update(actor: ActorContext, id: string, input: UpdateAircraftInput): Promise<AircraftDto>;
}

@injectable()
export class AircraftService implements AircraftServiceContract {
  constructor(
    @inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @inject(AIRCRAFT_REPOSITORY) private readonly aircraft: AircraftRepository,
    @inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
    @inject(SERVICE_RECORD_REPOSITORY) private readonly records: ServiceRecordRepository,
  ) {}

  list(
    actor: ActorContext,
    filters: AircraftFilters,
    page: PageQuery,
  ): Promise<Paginated<AircraftDto>> {
    return this.unitOfWork.run(
      actor,
      (context) => this.aircraft.list(context, filters, toPageRequest(page)),
    );
  }

  get(actor: ActorContext, id: string): Promise<AircraftDto> {
    return this.unitOfWork.run(actor, async (context) => {
      const found = await this.aircraft.find(context, id);
      if (!found) throw new NotFoundError("Aircraft was not found.");
      return found;
    });
  }

  detail(actor: ActorContext, id: string): Promise<AircraftDetailDto> {
    return this.unitOfWork.run(actor, async (context) => {
      const found = await this.aircraft.find(context, id);
      if (!found) throw new NotFoundError("Aircraft was not found.");
      const issues = await this.issues.listAll(context, { aircraftId: id });
      const records = await this.records.listByIssues(context, issues.map((issue) => issue.id));
      const events = await this.aircraft.listEvents(context, id);
      return { aircraft: found, issues, serviceRecords: records, events };
    });
  }

  create(actor: ActorContext, input: CreateAircraftInput): Promise<AircraftDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const normalized = normalizeCreate(input);
      await this.assertTailAvailable(context, normalized.tailNumber);
      const created = await this.aircraft.create(context, normalized);
      await this.aircraft.appendEvent(context, actor.personId, created.id, "aircraft_created", {
        tailNumber: created.tailNumber,
      });
      return created;
    });
  }

  update(actor: ActorContext, id: string, input: UpdateAircraftInput): Promise<AircraftDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.aircraft.find(context, id);
      if (!current) throw new NotFoundError("Aircraft was not found.");
      const changes = mergeChanges(current, input);
      await this.assertTailAvailable(context, changes.tailNumber, id);
      if (changes.lifecycle === "retired" && current.lifecycle !== "retired") {
        if (await this.aircraft.hasUnresolvedIssues(context, id)) {
          throw new RetirementBlockedError(
            "Resolve or cancel all issues before retiring this aircraft.",
          );
        }
      }
      const updated = await this.aircraft.update(context, id, changes);
      if (!updated) throw new NotFoundError("Aircraft was not found.");
      await this.aircraft.appendEvent(
        context,
        actor.personId,
        id,
        eventTypeForLifecycle(current.lifecycle, updated.lifecycle),
        eventPayload(current, updated),
      );
      return updated;
    });
  }

  private async assertTailAvailable(
    context: PersistenceContext,
    tailNumber: string,
    exceptId?: string,
  ): Promise<void> {
    const matches = await this.aircraft.listAll(context, { query: tailNumber });
    if (matches.some((item) => item.tailNumber === tailNumber && item.id !== exceptId)) {
      throw new UniqueConflictError("That tail number is already in use.");
    }
  }
}

function normalizeCreate(input: CreateAircraftInput): CreateAircraftInput {
  return {
    tailNumber: requireText(input.tailNumber, "Tail number").toUpperCase(),
    type: input.type,
    make: requireText(input.make, "Make"),
    model: requireText(input.model, "Model"),
    year: requireAircraftYear(input.year),
  };
}

function mergeChanges(current: AircraftDto, input: UpdateAircraftInput): AircraftChanges {
  return {
    tailNumber: input.tailNumber === undefined
      ? current.tailNumber
      : requireText(input.tailNumber, "Tail number").toUpperCase(),
    type: input.type ?? current.type,
    make: input.make === undefined ? current.make : requireText(input.make, "Make"),
    model: input.model === undefined ? current.model : requireText(input.model, "Model"),
    year: input.year === undefined ? current.year : requireAircraftYear(input.year),
    lifecycle: input.lifecycle ?? current.lifecycle,
  };
}

function eventTypeForLifecycle(previous: AircraftLifecycle, next: AircraftLifecycle): EventType {
  if (previous !== "retired" && next === "retired") return "aircraft_retired";
  if (previous === "retired" && next === "active") return "aircraft_reactivated";
  return "aircraft_updated";
}

function eventPayload(previous: AircraftDto, next: AircraftDto): JsonValue {
  return {
    previous: {
      tailNumber: previous.tailNumber,
      type: previous.type,
      make: previous.make,
      model: previous.model,
      year: previous.year,
      lifecycle: previous.lifecycle,
    },
    current: {
      tailNumber: next.tailNumber,
      type: next.type,
      make: next.make,
      model: next.model,
      year: next.year,
      lifecycle: next.lifecycle,
    },
  };
}
