import { ValidationError } from "../../libs/errors.ts";

export function requireText(value: string, field: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new ValidationError(`${field} is required.`);
  return trimmed;
}

export function requireSchedule(start: string, end: string): { start: string; end: string } {
  const startTime = Date.parse(start);
  const endTime = Date.parse(end);
  if (Number.isNaN(startTime) || Number.isNaN(endTime)) {
    throw new ValidationError("Repair window must contain valid dates.");
  }
  if (endTime <= startTime) {
    throw new ValidationError("Repair window end must be after its start.");
  }
  return { start: new Date(startTime).toISOString(), end: new Date(endTime).toISOString() };
}

export function requireAircraftYear(year: number): number {
  const maximum = new Date().getUTCFullYear();
  if (!Number.isInteger(year) || year <= 1900 || year > maximum) {
    throw new ValidationError(`Aircraft year must be between 1901 and ${maximum}.`);
  }
  return year;
}
