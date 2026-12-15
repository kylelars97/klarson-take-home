import type { JsonValue } from "@std/json/types";
import type { PersonReference } from "./people.ts";

export const EVENT_TYPES = [
  "issue_reported",
  "issue_updated",
  "schedule_updated",
  "schedule_removed",
  "assignments_updated",
  "work_started",
  "service_record_updated",
  "part_added",
  "part_updated",
  "part_removed",
  "issue_resolved",
  "issue_cancelled",
  "issue_reopened",
  "aircraft_created",
  "aircraft_updated",
  "aircraft_retired",
  "aircraft_reactivated",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface EventDto {
  id: string;
  actor: PersonReference;
  eventType: EventType;
  payload: JsonValue;
  createdAt: string;
}
