import { inject, injectable } from "tsyringe";
import type { ActorContext } from "../../models/actor.ts";
import type { PageQuery, Paginated } from "../../models/pagination.ts";
import type {
  CreatePersonInput,
  PersonDto,
  PersonFilters,
  UpdatePersonInput,
} from "../../models/people.ts";
import { type PersistenceContext, UNIT_OF_WORK, type UnitOfWork } from "../libs/database.ts";
import { ForbiddenError, NotFoundError } from "../libs/errors.ts";
import { ISSUE_REPOSITORY, type IssueRepository } from "../repositories/issues.ts";
import { PEOPLE_REPOSITORY, type PeopleRepository } from "../repositories/people.ts";
import { assertServiceManager } from "./libs/authorization.ts";
import { requireText } from "./libs/input-validation.ts";
import { toPageRequest } from "./libs/pagination.ts";

export const PEOPLE_SERVICE = Symbol("PeopleService");

export interface PeopleServiceContract {
  list(
    actor: ActorContext,
    filters: PersonFilters,
    page: PageQuery,
  ): Promise<Paginated<PersonDto>>;
  create(actor: ActorContext, input: CreatePersonInput): Promise<PersonDto>;
  update(actor: ActorContext, id: string, input: UpdatePersonInput): Promise<PersonDto>;
}

@injectable()
export class PeopleService implements PeopleServiceContract {
  constructor(
    @inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @inject(PEOPLE_REPOSITORY) private readonly people: PeopleRepository,
    @inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
  ) {}

  list(
    actor: ActorContext,
    filters: PersonFilters,
    page: PageQuery,
  ): Promise<Paginated<PersonDto>> {
    return this.unitOfWork.run(
      actor,
      (context) => this.people.list(context, filters, toPageRequest(page)),
    );
  }

  create(actor: ActorContext, input: CreatePersonInput): Promise<PersonDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, (context) =>
      this.people.create(context, {
        name: requireText(input.name, "Name"),
        role: input.role,
      }));
  }

  update(actor: ActorContext, id: string, input: UpdatePersonInput): Promise<PersonDto> {
    assertServiceManager(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const current = await this.people.findById(context, id);
      if (!current) throw new NotFoundError("Person was not found.");
      if (id === actor.personId && input.active === false) {
        throw new ForbiddenError("John cannot be deactivated in the demo.");
      }
      const nextName = input.name === undefined ? current.name : requireText(input.name, "Name");
      const nextRole = input.role ?? current.role;
      const nextActive = input.active ?? current.active;
      const updated = await this.people.update(context, id, {
        name: nextName,
        role: nextRole,
        active: nextActive,
      });
      if (!updated) throw new NotFoundError("Person was not found.");
      const removesAssignments = current.role === "mechanic" &&
        (!nextActive || nextRole !== "mechanic");
      if (removesAssignments) await this.recordRemovedAssignments(actor, context, updated);
      return updated;
    });
  }

  private async recordRemovedAssignments(
    actor: ActorContext,
    context: PersistenceContext,
    person: PersonDto,
  ): Promise<void> {
    const issueIds = await this.people.removeUnresolvedAssignments(context, person.id);
    for (const issueId of issueIds) {
      await this.issues.appendEvent(context, actor.personId, issueId, "assignments_updated", {
        removedMechanicId: person.id,
        reason: person.active ? "role_changed" : "mechanic_deactivated",
      });
    }
  }
}
