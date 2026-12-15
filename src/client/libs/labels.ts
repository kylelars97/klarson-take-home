import type { AircraftLifecycle, AircraftType, FlightStatus } from "../../models/aircraft.ts";
import type { EventType } from "../../models/events.ts";
import type { IssueStatus, Severity } from "../../models/issues.ts";
import type { Role } from "../../models/people.ts";
import type { ServiceRecordStatus } from "../../models/service-records.ts";

export const roleLabels: Record<Role, string> = {
  pilot: "Pilot",
  mechanic: "Mechanic",
  service_manager: "Service manager",
};

export const aircraftTypeLabels: Record<AircraftType, string> = {
  helicopter: "Helicopter",
  jet: "Jet",
  turboprop: "Turboprop",
};

export const lifecycleLabels: Record<AircraftLifecycle, string> = {
  active: "Active",
  retired: "Retired",
};

export const flightStatusLabels: Record<FlightStatus, string> = {
  cleared_to_fly: "Cleared to fly",
  grounded: "Grounded",
  maintenance: "Maintenance",
};

export const severityLabels: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const issueStatusLabels: Record<IssueStatus, string> = {
  reported: "Reported",
  scheduled: "Scheduled",
  in_progress: "In progress",
  resolved: "Resolved",
  cancelled: "Cancelled",
};

export const serviceRecordStatusLabels: Record<ServiceRecordStatus, string> = {
  draft: "Draft",
  final: "Final",
};

const eventTypeLabels: Record<EventType, string> = {
  issue_reported: "Issue reported",
  issue_updated: "Issue details updated",
  schedule_updated: "Schedule updated",
  schedule_removed: "Schedule removed",
  assignments_updated: "Assignments updated",
  work_started: "Repair started",
  service_record_updated: "Service record updated",
  part_added: "Part added",
  part_updated: "Part updated",
  part_removed: "Part removed",
  issue_resolved: "Issue resolved",
  issue_cancelled: "Issue cancelled",
  issue_reopened: "Issue reopened",
  aircraft_created: "Aircraft added",
  aircraft_updated: "Aircraft updated",
  aircraft_retired: "Aircraft retired",
  aircraft_reactivated: "Aircraft reactivated",
};

export function eventTypeLabel(eventType: EventType): string {
  return eventTypeLabels[eventType];
}

export function activeLabel(active: boolean): string {
  return active ? "Active" : "Inactive";
}
