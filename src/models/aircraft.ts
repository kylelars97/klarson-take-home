import type { EventDto } from "./events.ts";
import type { IssueDto } from "./issues.ts";
import type { ServiceRecordDto } from "./service-records.ts";

export const AIRCRAFT_TYPES = ["helicopter", "jet", "turboprop"] as const;
export type AircraftType = (typeof AIRCRAFT_TYPES)[number];

export const AIRCRAFT_LIFECYCLES = ["active", "retired"] as const;
export type AircraftLifecycle = (typeof AIRCRAFT_LIFECYCLES)[number];

export const FLIGHT_STATUSES = ["cleared_to_fly", "grounded", "maintenance"] as const;
export type FlightStatus = (typeof FLIGHT_STATUSES)[number];

export interface AircraftDto {
  id: string;
  tailNumber: string;
  type: AircraftType;
  make: string;
  model: string;
  year: number;
  lifecycle: AircraftLifecycle;
  flightStatus: FlightStatus;
  openIssueCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AircraftDetailDto {
  aircraft: AircraftDto;
  issues: IssueDto[];
  serviceRecords: ServiceRecordDto[];
  events: EventDto[];
}

export interface AircraftFilters {
  query?: string | undefined;
  flightStatus?: FlightStatus | undefined;
  lifecycle?: AircraftLifecycle | undefined;
}

export interface CreateAircraftInput {
  tailNumber: string;
  type: AircraftType;
  make: string;
  model: string;
  year: number;
}

export interface UpdateAircraftInput {
  tailNumber?: string | undefined;
  type?: AircraftType | undefined;
  make?: string | undefined;
  model?: string | undefined;
  year?: number | undefined;
  lifecycle?: AircraftLifecycle | undefined;
}
