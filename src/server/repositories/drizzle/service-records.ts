import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { injectable } from "tsyringe";
import type {
  CreatePartInput,
  ReplacedPartDto,
  ServiceRecordDto,
  ServiceRecordStatus,
} from "../../../models/service-records.ts";
import { people } from "../../../db/schema/people.sql.ts";
import { replacedParts, serviceRecords } from "../../../db/schema/service-records.sql.ts";
import type { PersistenceContext } from "../../libs/database.ts";
import type { PartChanges, PartWithContext, ServiceRecordRepository } from "../service-records.ts";

interface RecordRow {
  id: string;
  issueId: string;
  cycleNumber: number;
  status: ServiceRecordStatus;
  workSummary: string;
  startedAt: Date;
  finalizedAt: Date | null;
  updatedAt: Date;
  startedById: string;
  startedByName: string;
  completedById: string | null;
  completedByName: string | null;
}

@injectable()
export class DrizzleServiceRecordRepository implements ServiceRecordRepository {
  async listByIssue(context: PersistenceContext, issueId: string): Promise<ServiceRecordDto[]> {
    const rows = await this.loadRecords(context, [eq(serviceRecords.issueId, issueId)]);
    return this.attachParts(context, rows);
  }

  async listByIssues(context: PersistenceContext, issueIds: string[]): Promise<ServiceRecordDto[]> {
    if (issueIds.length === 0) return [];
    const rows = await this.loadRecords(context, [inArray(serviceRecords.issueId, issueIds)]);
    return this.attachParts(context, rows);
  }

  async findById(context: PersistenceContext, id: string): Promise<ServiceRecordDto | null> {
    const rows = await this.attachParts(
      context,
      await this.loadRecords(context, [eq(serviceRecords.id, id)]),
    );
    return rows[0] ?? null;
  }

  async findDraft(context: PersistenceContext, issueId: string): Promise<ServiceRecordDto | null> {
    const rows = await this.loadRecords(context, [
      eq(serviceRecords.issueId, issueId),
      eq(serviceRecords.status, "draft"),
    ]);
    const records = await this.attachParts(context, rows);
    return records[0] ?? null;
  }

  async createDraft(
    context: PersistenceContext,
    actorId: string,
    issueId: string,
  ): Promise<ServiceRecordDto> {
    const existing = await this.loadRecords(context, [eq(serviceRecords.issueId, issueId)]);
    const nextCycle = Math.max(0, ...existing.map((row) => row.cycleNumber)) + 1;
    const [row] = await context.tx
      .insert(serviceRecords)
      .values({ issueId, cycleNumber: nextCycle, startedBy: actorId })
      .returning({ id: serviceRecords.id });
    if (!row) throw new Error("Service record insert returned no row");
    const created = await this.findById(context, row.id);
    if (!created) throw new Error("Created service record could not be read");
    return created;
  }

  async updateDraft(
    context: PersistenceContext,
    id: string,
    workSummary: string,
  ): Promise<ServiceRecordDto> {
    const [row] = await context.tx
      .update(serviceRecords)
      .set({ workSummary: workSummary.trim(), updatedAt: new Date() })
      .where(eq(serviceRecords.id, id))
      .returning();
    if (!row) throw new Error("Draft service record update returned no row");
    const record = await this.findById(context, id);
    if (!record) throw new Error("Updated service record could not be read");
    return record;
  }

  async finalize(
    context: PersistenceContext,
    id: string,
    actorId: string,
    workSummary: string,
  ): Promise<ServiceRecordDto> {
    const now = new Date();
    await context.tx
      .update(serviceRecords)
      .set({
        status: "final",
        workSummary: workSummary.trim(),
        completedBy: actorId,
        finalizedAt: now,
        updatedAt: now,
      })
      .where(and(eq(serviceRecords.id, id), eq(serviceRecords.status, "draft")));
    const record = await this.findById(context, id);
    if (!record) throw new Error("Finalized service record could not be read");
    return record;
  }

  async addPart(
    context: PersistenceContext,
    recordId: string,
    input: CreatePartInput,
  ): Promise<ReplacedPartDto> {
    const [row] = await context.tx
      .insert(replacedParts)
      .values({ serviceRecordId: recordId, ...trimPart(input) })
      .returning();
    if (!row) throw new Error("Part insert returned no row");
    return toPartDto(row);
  }

  async updatePart(
    context: PersistenceContext,
    partId: string,
    changes: PartChanges,
  ): Promise<ReplacedPartDto> {
    const [row] = await context.tx
      .update(replacedParts)
      .set(trimPart(changes))
      .where(eq(replacedParts.id, partId))
      .returning();
    if (!row) throw new Error("Part update returned no row");
    return toPartDto(row);
  }

  async deletePart(context: PersistenceContext, partId: string): Promise<void> {
    await context.tx.delete(replacedParts).where(eq(replacedParts.id, partId));
  }

  async findPart(context: PersistenceContext, partId: string): Promise<PartWithContext | null> {
    const [row] = await context.tx
      .select({
        part: replacedParts,
        issueId: serviceRecords.issueId,
        recordStatus: serviceRecords.status,
      })
      .from(replacedParts)
      .innerJoin(serviceRecords, eq(serviceRecords.id, replacedParts.serviceRecordId))
      .where(eq(replacedParts.id, partId))
      .limit(1);
    return row
      ? { part: toPartDto(row.part), issueId: row.issueId, recordStatus: row.recordStatus }
      : null;
  }

  private loadRecords(context: PersistenceContext, conditions: SQL[]): Promise<RecordRow[]> {
    const started = alias(people, "started_person");
    const completed = alias(people, "completed_person");
    return context.tx
      .select({
        id: serviceRecords.id,
        issueId: serviceRecords.issueId,
        cycleNumber: serviceRecords.cycleNumber,
        status: serviceRecords.status,
        workSummary: serviceRecords.workSummary,
        startedAt: serviceRecords.startedAt,
        finalizedAt: serviceRecords.finalizedAt,
        updatedAt: serviceRecords.updatedAt,
        startedById: started.id,
        startedByName: started.name,
        completedById: completed.id,
        completedByName: completed.name,
      })
      .from(serviceRecords)
      .innerJoin(started, eq(started.id, serviceRecords.startedBy))
      .leftJoin(completed, eq(completed.id, serviceRecords.completedBy))
      .where(conditions.length === 1 ? conditions[0] : and(...conditions))
      .orderBy(desc(serviceRecords.cycleNumber));
  }

  private async attachParts(
    context: PersistenceContext,
    rows: RecordRow[],
  ): Promise<ServiceRecordDto[]> {
    if (rows.length === 0) return [];
    const parts = await context.tx
      .select()
      .from(replacedParts)
      .where(inArray(replacedParts.serviceRecordId, rows.map((row) => row.id)))
      .orderBy(replacedParts.createdAt);
    const byRecord = new Map<string, ReplacedPartDto[]>();
    for (const part of parts) {
      const list = byRecord.get(part.serviceRecordId) ?? [];
      list.push(toPartDto(part));
      byRecord.set(part.serviceRecordId, list);
    }
    return rows.map((row) => ({
      id: row.id,
      issueId: row.issueId,
      cycleNumber: row.cycleNumber,
      status: row.status,
      workSummary: row.workSummary,
      startedBy: { id: row.startedById, name: row.startedByName },
      startedAt: row.startedAt.toISOString(),
      completedBy: row.completedById && row.completedByName
        ? { id: row.completedById, name: row.completedByName }
        : null,
      finalizedAt: row.finalizedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
      parts: byRecord.get(row.id) ?? [],
    }));
  }
}

function trimPart(input: PartChanges): PartChanges {
  return {
    partName: input.partName.trim(),
    partNumber: input.partNumber.trim(),
    oldSerialNumber: input.oldSerialNumber.trim(),
    newSerialNumber: input.newSerialNumber.trim(),
  };
}

function toPartDto(row: typeof replacedParts.$inferSelect): ReplacedPartDto {
  return {
    id: row.id,
    serviceRecordId: row.serviceRecordId,
    partName: row.partName,
    partNumber: row.partNumber,
    oldSerialNumber: row.oldSerialNumber,
    newSerialNumber: row.newSerialNumber,
    createdAt: row.createdAt.toISOString(),
  };
}
