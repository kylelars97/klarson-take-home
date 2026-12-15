import { assertEquals } from "@std/assert";
import type { AircraftDto } from "../../src/models/aircraft.ts";
import type { IssueDto } from "../../src/models/issues.ts";
import type { CalendarWindowDto } from "../../src/models/reporting.ts";
import { createTestApplication, readJson, roleRequest } from "../helpers/test-app.ts";

Deno.test("calendar includes overlap boundaries and excludes windows touching range edges", async () => {
  const application = createTestApplication();
  try {
    const aircraft = await readJson<AircraftDto>(
      await application.app.request(
        "/api/aircraft",
        roleRequest("POST", "service_manager", {
          tailNumber: `K${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          type: "jet",
          make: "Gulfstream",
          model: "G280",
          year: 2020,
        }),
      ),
    );
    const base = Date.UTC(2100, 0, 1) +
      Math.floor(Math.random() * 1000) * 24 * 60 * 60 * 1000;
    const marker = crypto.randomUUID().slice(0, 8);
    const hour = 60 * 60 * 1000;
    const day = 24 * hour;
    const windows = [
      {
        title: `Starts before range ${marker}`,
        start: new Date(base - 4 * hour).toISOString(),
        end: new Date(base + 2 * hour).toISOString(),
      },
      {
        title: `Starts inside range ${marker}`,
        start: new Date(base + 8 * day + 20 * hour).toISOString(),
        end: new Date(base + 12 * day + 2 * hour).toISOString(),
      },
      {
        title: `Ends at range start ${marker}`,
        start: new Date(base - 4 * hour).toISOString(),
        end: new Date(base).toISOString(),
      },
      {
        title: `Starts at range end ${marker}`,
        start: new Date(base + 10 * day).toISOString(),
        end: new Date(base + 10 * day + 2 * hour).toISOString(),
      },
    ];
    for (const window of windows) {
      const issue = await readJson<IssueDto>(
        await application.app.request(
          "/api/issues",
          roleRequest("POST", "service_manager", {
            aircraftId: aircraft.id,
            title: window.title,
            description: `${window.title} description.`,
            severity: "low",
            observedAt: new Date(base - day).toISOString(),
          }),
        ),
      );
      await readJson<IssueDto>(
        await application.app.request(
          `/api/issues/${issue.id}/schedule`,
          roleRequest("PUT", "service_manager", { start: window.start, end: window.end }),
        ),
      );
    }
    const result = await readJson<CalendarWindowDto[]>(
      await application.app.request(
        `/api/calendar?from=${new Date(base).toISOString()}&to=${
          new Date(base + 10 * day).toISOString()
        }`,
        roleRequest("GET"),
      ),
    );
    assertEquals(result.length, 2);
    assertEquals(
      new Set(result.map((window) => window.title)),
      new Set([
        `Starts before range ${marker}`,
        `Starts inside range ${marker}`,
      ]),
    );
  } finally {
    await application.close();
  }
});
