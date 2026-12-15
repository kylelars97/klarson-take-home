import { assertEquals } from "@std/assert";
import { deriveFlightStatus, sortTriage } from "../../src/server/services/libs/airworthiness.ts";

Deno.test("flight status prioritizes grounding high issues over maintenance", () => {
  assertEquals(deriveFlightStatus(1, 1), "grounded");
  assertEquals(deriveFlightStatus(0, 1), "maintenance");
  assertEquals(deriveFlightStatus(0, 0), "cleared_to_fly");
});

Deno.test("triage sorts unscheduled first, then severity, then oldest observation", () => {
  const issues = [
    {
      scheduleStart: "2030-01-01T00:00:00.000Z",
      severity: "high",
      observedAt: "2029-01-01T00:00:00.000Z",
    },
    { scheduleStart: null, severity: "low", observedAt: "2028-01-01T00:00:00.000Z" },
    { scheduleStart: null, severity: "high", observedAt: "2029-06-01T00:00:00.000Z" },
    { scheduleStart: null, severity: "high", observedAt: "2029-05-01T00:00:00.000Z" },
  ];
  const sorted = sortTriage(issues);
  assertEquals(sorted.map((issue) => issue.observedAt), [
    "2029-05-01T00:00:00.000Z",
    "2029-06-01T00:00:00.000Z",
    "2028-01-01T00:00:00.000Z",
    "2029-01-01T00:00:00.000Z",
  ]);
});
