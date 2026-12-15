import type { PageRequest, Paginated } from "../../models/pagination.ts";
import type { CreatePersonInput, PersonDto, PersonFilters } from "../../models/people.ts";
import type { PersistenceContext } from "../libs/database.ts";

export const PEOPLE_REPOSITORY = Symbol("PeopleRepository");

export type PersonChanges = Partial<CreatePersonInput & { active: boolean }>;

export interface PeopleRepository {
  list(
    context: PersistenceContext,
    filters: PersonFilters,
    page: PageRequest,
  ): Promise<Paginated<PersonDto>>;
  findById(context: PersistenceContext, id: string): Promise<PersonDto | null>;
  create(context: PersistenceContext, input: CreatePersonInput): Promise<PersonDto>;
  update(context: PersistenceContext, id: string, patch: PersonChanges): Promise<PersonDto | null>;
  removeUnresolvedAssignments(context: PersistenceContext, mechanicId: string): Promise<string[]>;
}
