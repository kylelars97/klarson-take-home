import { inject, injectable } from "tsyringe";
import type { ActorContext } from "../../models/actor.ts";
import type { PageQuery, Paginated } from "../../models/pagination.ts";
import type {
  AssignmentsInput,
  CancelIssueInput,
  CreateIssueInput,
  IssueDetailDto,
  IssueDto,
  IssueFilters,
  ResolveIssueInput,
  ScheduleInput,
  UpdateIssueInput,
} from "../../models/issues.ts";
import { type PersistenceContext, UNIT_OF_WORK, type UnitOfWork } from "../libs/database.ts";
import {
  ForbiddenError,
  InvalidTransitionError,
  NotFoundError,
  ValidationError,
} from "../libs/errors.ts";
import { AIRCRAFT_REPOSITORY, type AircraftRepository } from "../repositories/aircraft.ts";
import { ISSUE_REPOSITORY, type IssueRepository } from "../repositories/issues.ts";
import { PEOPLE_REPOSITORY, type PeopleRepository } from "../repositories/people.ts";
import {
  SERVICE_RECORD_REPOSITORY,
  type ServiceRecordRepository,
} from "../repositories/service-records.ts";
import { isUnresolved } from "./libs/airworthiness.ts";
import {
  assertActive,
  assertIssueEditor,
  assertRepairActor,
  assertServiceManager,
  isAssigned,
} from "./libs/authorization.ts";
import { requireSchedule, requireText } from "./libs/input-validation.ts";
import { toPageRequest } from "./libs/pagination.ts";

export const ISSUE_SERVICE = Symbol("IssueService");

export interface IssueServiceContract {
  list(
    actor: ActorContext,
    filters: IssueFilters,
    page: PageQuery,
  ): Promise<Paginated<IssueDto>>;
  get(actor: ActorContext, id: string): Promise<IssueDto>;
  detail(actor: ActorContext, id: string): Promise<IssueDetailDto>;
  create(actor: ActorContext, input: CreateIssueInput): Promise<IssueDto>;
  update(actor: ActorContext, id: string, input: UpdateIssueInput): Promise<IssueDto>;
  setSchedule(actor: ActorContext, id: string, input: ScheduleInput): Promise<IssueDto>;
  removeSchedule(actor: ActorContext, id: string): Promise<IssueDto>;
  setAssignments(actor: ActorContext, id: string, input: AssignmentsInput): Promise<IssueDto>;
  start(actor: ActorContext, id: string): Promise<IssueDto>;
  cancel(actor: ActorContext, id: string, input: CancelIssueInput): Promise<IssueDto>;
  reopen(actor: ActorContext, id: string): Promise<IssueDto>;
  resolve(actor: ActorContext, id: string, input: ResolveIssueInput): Promise<IssueDto>;
}

@injectable()
export class IssueService implements IssueServiceContract {
  constructor(
    @inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
    @inject(AIRCRAFT_REPOSITORY) private readonly aircraft: AircraftRepository,
    @inject(PEOPLE_REPOSITORY) private readonly people: PeopleRepository,
    @inject(SERVICE_RECORD_REPOSITORY) private readonly records: ServiceRecordRepository,
  ) {}

  list(
    actor: ActorContext,
    filters: IssueFilters,
    page: PageQuery,
  ): Promise<Paginated<IssueDto>> {
    return this.unitOfWork.run(
      actor,
      (context) => this.issues.list(context, filters, toPageRequest(page)),
    );
  }

  get(actor: ActorContext, id: string): Promise<IssueDto> {
    return this.unitOfWork.run(actor, (context) => this.find(context, id));
  }

  detail(actor: ActorContext, id: string): Promise<IssueDetailDto> {
    return this.unitOfWork.run(actor, async (context) => {
      const issue = await this.find(context, id);
      const serviceRecords = await this.records.listByIssue(context, id);
      const events = await this.issues.listEvents(context, id);
      return { issue, serviceRecords, events };
    });
  }

  create(actor: ActorContext, input: CreateIssueInput): Promise<IssueDto> {
    assertActive(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const aircraft = await this.aircraft.find(context, input.aircraftId);
      if (!aircraft) throw new NotFoundError("Aircraft was not found.");
      if (aircraft.lifecycle !== "active") {
        throw new ValidationError("Issues cannot be reported against retired aircraft.");
      }
      if (Number.isNaN(Date.parse(input.observedAt))) {
        throw new ValidationError("Observed time must be a valid date.");
      }
      const created = await this.issues.create(context, actor.personId, {
        ...input,
        title: requireText(input.title, "Title"),
        description: requireText(input.description, "Description"),
        component: input.component?.trim() || null,
      });
      await this.issues.appendEvent(context, actor.personId, created.id, "issue_reported", {
        severity: created.severity,
        aircraftId: created.aircraftId,
      });
      return created;
    });
  }

  update(actor: ActorContext, id: string, input: UpdateIssueInput): Promise<IssueDto> {
    assertActive(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (!isUnresolved(current.status)) {
        throw new InvalidTransitionError("Resolved or cancelled issues are immutable.");
      }
      assertIssueEditor(actor, current, input);
      const updated = await this.issues.update(context, id, {
        title: input.title === undefined ? current.title : requireText(input.title, "Title"),
        description: input.description === undefined
          ? current.description
          : requireText(input.description, "Description"),
        component: input.component === undefined
          ? current.component
          : input.component?.trim() || null,
        severity: input.severity ?? current.severity,
        status: current.status,
        scheduleStart: current.scheduleStart,
        scheduleEnd: current.scheduleEnd,
        cancellationReason: current.cancellationReason,
      });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "issue_updated", {
        changedFields: Object.keys(input),
      });
      return updated;
    });
  }

  setSchedule(actor: ActorContext, id: string, input: ScheduleInput): Promise<IssueDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (current.status !== "reported" && current.status !== "scheduled") {
        throw new InvalidTransitionError("Only unscheduled or scheduled issues can be scheduled.");
      }
      const schedule = requireSchedule(input.start, input.end);
      const updated = await this.issues.update(context, id, {
        ...current,
        status: "scheduled",
        scheduleStart: schedule.start,
        scheduleEnd: schedule.end,
      });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "schedule_updated", {
        start: schedule.start,
        end: schedule.end,
      });
      return updated;
    });
  }

  removeSchedule(actor: ActorContext, id: string): Promise<IssueDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (current.status !== "scheduled") {
        throw new InvalidTransitionError("Only a scheduled issue can be returned to triage.");
      }
      const updated = await this.issues.update(context, id, {
        ...current,
        status: "reported",
        scheduleStart: null,
        scheduleEnd: null,
      });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "schedule_removed", {
        previousStart: current.scheduleStart,
        previousEnd: current.scheduleEnd,
      });
      return updated;
    });
  }

  setAssignments(actor: ActorContext, id: string, input: AssignmentsInput): Promise<IssueDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (!isUnresolved(current.status)) {
        throw new InvalidTransitionError("Assignments cannot change on a closed issue.");
      }
      const mechanicIds = [...new Set(input.mechanicIds)];
      for (const mechanicId of mechanicIds) {
        const person = await this.people.findById(context, mechanicId);
        if (!person || !person.active || person.role !== "mechanic") {
          throw new ValidationError("Every assignee must be an active mechanic.");
        }
      }
      await this.issues.setAssignments(context, actor.personId, id, mechanicIds);
      await this.issues.appendEvent(context, actor.personId, id, "assignments_updated", {
        mechanicIds,
      });
      return this.find(context, id);
    });
  }

  start(actor: ActorContext, id: string): Promise<IssueDto> {
    assertRepairActor(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (current.status !== "scheduled") {
        throw new InvalidTransitionError("Only a scheduled issue can be started.");
      }
      if (actor.actingRole === "mechanic" && !isAssigned(current.assignments, actor.personId)) {
        throw new ForbiddenError("Only assigned mechanics may start this repair.");
      }
      const draft = await this.records.createDraft(context, actor.personId, id);
      const updated = await this.issues.update(context, id, { ...current, status: "in_progress" });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "work_started", {
        serviceRecordId: draft.id,
        cycleNumber: draft.cycleNumber,
      });
      return updated;
    });
  }

  cancel(actor: ActorContext, id: string, input: CancelIssueInput): Promise<IssueDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (!isUnresolved(current.status)) {
        throw new InvalidTransitionError("Only unresolved issues can be cancelled.");
      }
      const reason = requireText(input.reason, "Cancellation reason");
      const updated = await this.issues.update(context, id, {
        ...current,
        status: "cancelled",
        cancellationReason: reason,
      });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "issue_cancelled", { reason });
      return updated;
    });
  }

  reopen(actor: ActorContext, id: string): Promise<IssueDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (current.status !== "resolved") {
        throw new InvalidTransitionError("Only resolved issues can be reopened.");
      }
      const updated = await this.issues.update(context, id, {
        ...current,
        status: "reported",
        scheduleStart: null,
        scheduleEnd: null,
        cancellationReason: null,
      });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "issue_reopened", {
        previousFinalizedCycleCount:
          (await this.records.listByIssue(context, id)).filter((record) =>
            record.status === "final"
          ).length,
      });
      return updated;
    });
  }

  resolve(actor: ActorContext, id: string, input: ResolveIssueInput): Promise<IssueDto> {
    assertRepairActor(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.find(context, id);
      if (current.status !== "in_progress") {
        throw new InvalidTransitionError("Only an in-progress issue can be resolved.");
      }
      const draft = await this.records.findDraft(context, id);
      if (!draft) {
        throw new InvalidTransitionError("This repair has no draft service record.");
      }
      const summary = requireText(input.workSummary, "Work summary");
      const finalized = await this.records.finalize(context, draft.id, actor.personId, summary);
      if (finalized.status !== "final") {
        throw new InvalidTransitionError("The service record could not be finalized.");
      }
      const updated = await this.issues.update(context, id, { ...current, status: "resolved" });
      if (!updated) throw new NotFoundError("Issue was not found.");
      await this.issues.appendEvent(context, actor.personId, id, "issue_resolved", {
        serviceRecordId: finalized.id,
        summary,
      });
      return updated;
    });
  }

  private async find(context: PersistenceContext, id: string): Promise<IssueDto> {
    const issue = await this.issues.find(context, id);
    if (!issue) throw new NotFoundError("Issue was not found.");
    return issue;
  }
}
