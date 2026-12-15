import { assertThrows } from "@std/assert";
import {
  requireAircraftYear,
  requireSchedule,
  requireText,
} from "../../src/server/services/libs/input-validation.ts";

Deno.test("repair schedule accepts equal boundaries as invalid and normalizes valid dates", () => {
  assertThrows(() => requireSchedule("2030-01-01T10:00:00.000Z", "2030-01-01T10:00:00.000Z"));
  const schedule = requireSchedule("2030-01-01T10:00:00+02:00", "2030-01-01T11:00:00+02:00");
  assertSchedule(schedule);
});

Deno.test("text and aircraft year validation reject blank or impossible values", () => {
  assertThrows(() => requireText("   ", "Title"));
  assertThrows(() => requireAircraftYear(1800));
  assertThrows(() => requireAircraftYear(new Date().getUTCFullYear() + 1));
});

function assertSchedule(schedule: { start: string; end: string }): void {
  if (!schedule.start.endsWith("Z") || !schedule.end.endsWith("Z")) {
    throw new Error("Expected UTC timestamps");
  }
}
