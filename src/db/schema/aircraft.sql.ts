import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { JsonValue } from "@std/json/types";
import { AIRCRAFT_LIFECYCLES, AIRCRAFT_TYPES } from "../../models/aircraft.ts";
import { people } from "./people.sql.ts";
import { crudPolicies } from "./crud-policies.ts";
import { actorId } from "./policy-sql.ts";
import { actingRoles, readerRoles, serviceManagerRole } from "./roles.ts";

export const aircraft = pgTable(
  "aircraft",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tailNumber: text("tail_number").notNull(),
    type: text("type", { enum: AIRCRAFT_TYPES }).notNull(),
    make: text("make").notNull(),
    model: text("model").notNull(),
    year: integer("year").notNull(),
    lifecycle: text("lifecycle", { enum: AIRCRAFT_LIFECYCLES }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("aircraft_tail_number_key").on(table.tailNumber),
    index("aircraft_lifecycle_type_idx").on(table.lifecycle, table.type),
    check("aircraft_tail_number_uppercase", sql`${table.tailNumber} = upper(${table.tailNumber})`),
    check("aircraft_type_valid", sql`${table.type} IN ('helicopter', 'jet', 'turboprop')`),
    check("aircraft_lifecycle_valid", sql`${table.lifecycle} IN ('active', 'retired')`),
    check(
      "aircraft_year_valid",
      sql`${table.year} > 1900 AND ${table.year} <= EXTRACT(YEAR FROM CURRENT_DATE)::integer`,
    ),
    check(
      "aircraft_text_not_blank",
      sql`length(trim(${table.make})) > 0 AND length(trim(${table.model})) > 0`,
    ),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    pgPolicy("aircraft_insert", { for: "insert", to: serviceManagerRole, withCheck: sql`true` }),
    pgPolicy("aircraft_update", { for: "update", to: serviceManagerRole, using: sql`true` }),
  ],
).enableRLS();

export const aircraftEvents = pgTable(
  "aircraft_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    aircraftId: uuid("aircraft_id")
      .notNull()
      .references(() => aircraft.id),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => people.id),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").$type<JsonValue>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull()
      .defaultNow(),
  },
  (table) => [
    index("aircraft_events_aircraft_created_idx").on(table.aircraftId, table.createdAt),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    pgPolicy("aircraft_events_insert", {
      for: "insert",
      to: actingRoles,
      withCheck: sql`${table.actorId} = ${actorId}`,
    }),
  ],
).enableRLS();
