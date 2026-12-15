import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { SERVICE_RECORD_STATUSES } from "../../models/service-records.ts";
import { issues } from "./issues.sql.ts";
import { crudPolicies } from "./crud-policies.ts";
import { people } from "./people.sql.ts";
import { actorId } from "./policy-sql.ts";
import { mechanicRole, readerRoles, serviceManagerRole } from "./roles.ts";

export const serviceRecords = pgTable(
  "service_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id),
    cycleNumber: integer("cycle_number").notNull(),
    status: text("status", { enum: SERVICE_RECORD_STATUSES }).notNull().default("draft"),
    workSummary: text("work_summary").notNull().default(""),
    startedBy: uuid("started_by")
      .notNull()
      .references(() => people.id),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedBy: uuid("completed_by").references(() => people.id),
    finalizedAt: timestamp("finalized_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("service_records_issue_cycle_key").on(table.issueId, table.cycleNumber),
    uniqueIndex("service_records_one_draft_key").on(table.issueId).where(
      sql`${table.status} = 'draft'`,
    ),
    index("service_records_issue_started_idx").on(table.issueId, table.startedAt),
    check("service_records_cycle_positive", sql`${table.cycleNumber} > 0`),
    check("service_records_status_valid", sql`${table.status} IN ('draft', 'final')`),
    check(
      "service_records_final_complete",
      sql`(${table.status} = 'draft' AND ${table.completedBy} IS NULL AND ${table.finalizedAt} IS NULL) OR (${table.status} = 'final' AND ${table.completedBy} IS NOT NULL AND ${table.finalizedAt} IS NOT NULL AND length(trim(${table.workSummary})) > 0)`,
    ),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    pgPolicy("service_records_insert", {
      for: "insert",
      to: [mechanicRole, serviceManagerRole],
      withCheck: sql`true`,
    }),
    ...crudPolicies({ role: serviceManagerRole, read: null, modify: true }),
    pgPolicy("service_records_mechanic_update", {
      for: "update",
      to: mechanicRole,
      using:
        sql`${table.status} = 'draft' AND EXISTS (SELECT 1 FROM issues issue WHERE issue.id = ${table.issueId} AND issue.status = 'in_progress')`,
      withCheck:
        sql`${table.status} = 'final' OR EXISTS (SELECT 1 FROM issue_assignments assignment WHERE assignment.issue_id = ${table.issueId} AND assignment.mechanic_id = ${actorId})`,
    }),
  ],
).enableRLS();

export const replacedParts = pgTable(
  "replaced_parts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceRecordId: uuid("service_record_id")
      .notNull()
      .references(() => serviceRecords.id),
    partName: text("part_name").notNull(),
    partNumber: text("part_number").notNull(),
    oldSerialNumber: text("old_serial_number").notNull(),
    newSerialNumber: text("new_serial_number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("replaced_parts_record_created_idx").on(table.serviceRecordId, table.createdAt),
    check(
      "replaced_parts_fields_not_blank",
      sql`length(trim(${table.partName})) > 0 AND length(trim(${table.partNumber})) > 0 AND length(trim(${table.oldSerialNumber})) > 0 AND length(trim(${table.newSerialNumber})) > 0`,
    ),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    ...crudPolicies({ role: serviceManagerRole, read: null, modify: true }),
    ...crudPolicies({
      role: mechanicRole,
      read: null,
      modify:
        sql`EXISTS (SELECT 1 FROM service_records record JOIN issues issue ON issue.id = record.issue_id JOIN issue_assignments assignment ON assignment.issue_id = issue.id WHERE record.id = ${table.serviceRecordId} AND record.status = 'draft' AND issue.status = 'in_progress' AND assignment.mechanic_id = ${actorId})`,
    }),
  ],
).enableRLS();
