import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { JsonValue } from "@std/json/types";
import { ISSUE_STATUSES, SEVERITIES } from "../../models/issues.ts";
import { aircraft } from "./aircraft.sql.ts";
import { crudPolicies } from "./crud-policies.ts";
import { people } from "./people.sql.ts";
import { actorId } from "./policy-sql.ts";
import { actingRoles, mechanicRole, readerRoles, serviceManagerRole } from "./roles.ts";

export const issues = pgTable(
  "issues",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    aircraftId: uuid("aircraft_id")
      .notNull()
      .references(() => aircraft.id),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => people.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    component: text("component"),
    severity: text("severity", { enum: SEVERITIES }).notNull(),
    status: text("status", { enum: ISSUE_STATUSES }).notNull().default("reported"),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    scheduleStart: timestamp("schedule_start", { withTimezone: true }),
    scheduleEnd: timestamp("schedule_end", { withTimezone: true }),
    cancellationReason: text("cancellation_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("issues_aircraft_created_idx").on(table.aircraftId, table.createdAt),
    index("issues_status_severity_observed_idx").on(table.status, table.severity, table.observedAt),
    index("issues_schedule_start_idx").on(table.scheduleStart),
    check(
      "issues_text_not_blank",
      sql`length(trim(${table.title})) > 0 AND length(trim(${table.description})) > 0`,
    ),
    check("issues_severity_valid", sql`${table.severity} IN ('low', 'medium', 'high')`),
    check(
      "issues_status_valid",
      sql`${table.status} IN ('reported', 'scheduled', 'in_progress', 'resolved', 'cancelled')`,
    ),
    check(
      "issues_schedule_pair",
      sql`(${table.scheduleStart} IS NULL AND ${table.scheduleEnd} IS NULL) OR (${table.scheduleStart} IS NOT NULL AND ${table.scheduleEnd} IS NOT NULL AND ${table.scheduleEnd} > ${table.scheduleStart})`,
    ),
    check(
      "issues_status_schedule",
      sql`(${table.status} = 'reported' AND ${table.scheduleStart} IS NULL) OR (${table.status} IN ('scheduled', 'in_progress', 'resolved') AND ${table.scheduleStart} IS NOT NULL) OR ${table.status} = 'cancelled'`,
    ),
    check(
      "issues_cancellation_reason",
      sql`(${table.status} = 'cancelled' AND ${table.cancellationReason} IS NOT NULL AND length(trim(${table.cancellationReason})) > 0) OR (${table.status} <> 'cancelled' AND ${table.cancellationReason} IS NULL)`,
    ),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    pgPolicy("issues_insert", {
      for: "insert",
      to: actingRoles,
      withCheck: sql`${table.reporterId} = ${actorId}`,
    }),
    pgPolicy("issues_manager_update", {
      for: "update",
      to: serviceManagerRole,
      using: sql`true`,
    }),
    pgPolicy("issues_mechanic_update", {
      for: "update",
      to: mechanicRole,
      using:
        sql`${table.status} = 'in_progress' OR (${table.status} IN ('reported', 'scheduled') AND EXISTS (SELECT 1 FROM issue_assignments assignment WHERE assignment.issue_id = ${table.id} AND assignment.mechanic_id = ${actorId}))`,
      withCheck:
        sql`${table.status} = 'resolved' OR (${table.status} IN ('reported', 'scheduled', 'in_progress') AND EXISTS (SELECT 1 FROM issue_assignments assignment WHERE assignment.issue_id = ${table.id} AND assignment.mechanic_id = ${actorId}))`,
    }),
  ],
).enableRLS();

export const issueAssignments = pgTable(
  "issue_assignments",
  {
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id),
    mechanicId: uuid("mechanic_id")
      .notNull()
      .references(() => people.id),
    assignedBy: uuid("assigned_by")
      .notNull()
      .references(() => people.id),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.issueId, table.mechanicId] }),
    index("issue_assignments_mechanic_idx").on(table.mechanicId),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    ...crudPolicies({ role: serviceManagerRole, read: null, modify: true }),
  ],
).enableRLS();

export const issueEvents = pgTable(
  "issue_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    issueId: uuid("issue_id")
      .notNull()
      .references(() => issues.id),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => people.id),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").$type<JsonValue>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull()
      .defaultNow(),
  },
  (table) => [
    index("issue_events_issue_created_idx").on(table.issueId, table.createdAt),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    pgPolicy("issue_events_insert", {
      for: "insert",
      to: actingRoles,
      withCheck: sql`${table.actorId} = ${actorId}`,
    }),
  ],
).enableRLS();
