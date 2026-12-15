import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { ROLES } from "../../models/people.ts";
import { crudPolicies } from "./crud-policies.ts";
import { readerRoles, serviceManagerRole } from "./roles.ts";

export const people = pgTable(
  "people",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    role: text("role", { enum: ROLES }).notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("people_role_active_idx").on(table.role, table.active),
    check("people_name_not_blank", sql`length(trim(${table.name})) > 0`),
    check("people_role_valid", sql`${table.role} IN ('pilot', 'mechanic', 'service_manager')`),
    ...crudPolicies({ role: readerRoles, read: true, modify: null }),
    pgPolicy("people_insert", { for: "insert", to: serviceManagerRole, withCheck: sql`true` }),
    pgPolicy("people_update", { for: "update", to: serviceManagerRole, using: sql`true` }),
  ],
).enableRLS();
