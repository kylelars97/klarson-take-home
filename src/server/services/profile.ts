import { inject, injectable } from "tsyringe";
import type { ActorContext } from "../../models/actor.ts";
import type { ProfileDto, Role } from "../../models/people.ts";
import { PEOPLE_REPOSITORY, type PeopleRepository } from "../repositories/people.ts";
import { UNIT_OF_WORK, type UnitOfWork } from "../libs/database.ts";
import { ForbiddenError, NotFoundError } from "../libs/errors.ts";

export const PROFILE_SERVICE = Symbol("ProfileService");

export interface ProfileServiceContract {
  getProfile(actor: ActorContext): Promise<ProfileDto>;
  validateActingRole(actor: ActorContext, nextRole: Role): Promise<ProfileDto>;
}

@injectable()
export class ProfileService implements ProfileServiceContract {
  constructor(
    @inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @inject(PEOPLE_REPOSITORY) private readonly people: PeopleRepository,
  ) {}

  getProfile(actor: ActorContext): Promise<ProfileDto> {
    return this.unitOfWork.run(actor, async (context) => {
      const person = await this.people.findById(context, actor.personId);
      if (!person) throw new NotFoundError("Demo user was not found.");
      if (!person.active) throw new ForbiddenError("Your account is inactive.");
      return { person, actingRole: actor.actingRole };
    });
  }

  validateActingRole(actor: ActorContext, nextRole: Role): Promise<ProfileDto> {
    return this.unitOfWork.run(actor, async (context) => {
      const person = await this.people.findById(context, actor.personId);
      if (!person) throw new NotFoundError("Demo user was not found.");
      if (!person.active) throw new ForbiddenError("Your account is inactive.");
      return { person, actingRole: nextRole };
    });
  }
}
