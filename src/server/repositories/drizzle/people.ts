import { and, eq, ilike, inArray, type SQL, sql } from "drizzle-orm";
import { injectable } from "tsyringe";
import type { PageRequest, Paginated } from "../../../models/pagination.ts";
import type { CreatePersonInput, PersonDto, PersonFilters } from "../../../models/people.ts";
import { issueAssignments, issues } from "../../../db/schema/issues.sql.ts";
import { people } from "../../../db/schema/people.sql.ts";
import type { PersistenceContext } from "../../libs/database.ts";
import type { PeopleRepository, PersonChanges } from "../people.ts";

@injectable()
export class DrizzlePeopleRepository implements PeopleRepository {
  async list(
    context: PersistenceContext,
    filters: PersonFilters,
    page: PageRequest,
  ): Promise<Paginated<PersonDto>> {
    const conditions: SQL[] = [];
    if (filters.query) conditions.push(ilike(people.name, `%${filters.query}%`));
    if (filters.role) conditions.push(eq(people.role, filters.role));
    if (filters.active !== undefined) conditions.push(eq(people.active, filters.active));
    const where = conditions.length ? and(...conditions) : undefined;
    const [countRow] = await context.tx
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(people)
      .where(where);
    const rows = await context.tx
      .select()
      .from(people)
      .where(where)
      .orderBy(people.name)
      .limit(page.pageSize)
      .offset((page.page - 1) * page.pageSize);
    const total = countRow?.count ?? 0;
    return {
      items: rows.map(toPersonDto),
      pagination: {
        page: page.page,
        pageSize: page.pageSize,
        total,
        totalPages: Math.ceil(total / page.pageSize),
      },
    };
  }

  async findById(context: PersistenceContext, id: string): Promise<PersonDto | null> {
    const [row] = await context.tx.select().from(people).where(eq(people.id, id)).limit(1);
    return row ? toPersonDto(row) : null;
  }

  async create(context: PersistenceContext, input: CreatePersonInput): Promise<PersonDto> {
    const [row] = await context.tx
      .insert(people)
      .values({ name: input.name.trim(), role: input.role })
      .returning();
    if (!row) throw new Error("Person insert returned no row");
    return toPersonDto(row);
  }

  async update(
    context: PersistenceContext,
    id: string,
    patch: PersonChanges,
  ): Promise<PersonDto | null> {
    const [row] = await context.tx
      .update(people)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(people.id, id))
      .returning();
    return row ? toPersonDto(row) : null;
  }

  async removeUnresolvedAssignments(
    context: PersistenceContext,
    mechanicId: string,
  ): Promise<string[]> {
    const affected = await context.tx
      .select({ issueId: issueAssignments.issueId })
      .from(issueAssignments)
      .innerJoin(issues, eq(issues.id, issueAssignments.issueId))
      .where(and(
        eq(issueAssignments.mechanicId, mechanicId),
        inArray(issues.status, ["reported", "scheduled", "in_progress"]),
      ));
    const issueIds = affected.map((row) => row.issueId);
    if (issueIds.length === 0) return [];
    await context.tx
      .delete(issueAssignments)
      .where(and(
        eq(issueAssignments.mechanicId, mechanicId),
        inArray(issueAssignments.issueId, issueIds),
      ));
    return issueIds;
  }
}

function toPersonDto(row: typeof people.$inferSelect): PersonDto {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
