import { assert, assertEquals } from "@std/assert";
import type { AircraftDetailDto, AircraftDto } from "../../src/models/aircraft.ts";
import type { ApiErrorBody } from "../../src/models/api.ts";
import type { IssueDetailDto, IssueDto } from "../../src/models/issues.ts";
import { createTestApplication, readJson, roleRequest } from "../helpers/test-app.ts";

Deno.test("high-severity report moves through repair, resolution, reopen, and cancellation", async () => {
  const application = createTestApplication();
  try {
    const aircraft = await readJson<AircraftDto>(
      await application.app.request(
        "/api/aircraft",
        roleRequest("POST", "service_manager", {
          tailNumber: `C${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          type: "turboprop",
          make: "Pilatus",
          model: "PC-24",
          year: 2022,
        }),
      ),
    );
    const issue = await readJson<IssueDto>(
      await application.app.request(
        "/api/issues",
        roleRequest("POST", "service_manager", {
          aircraftId: aircraft.id,
          title: "Cracked cockpit window",
          description: "Crack visible along the right cockpit window edge.",
          component: "windshield",
          severity: "high",
          observedAt: "2030-01-01T09:00:00.000Z",
        }),
      ),
    );
    let currentAircraft = await readJson<AircraftDto>(
      await application.app.request(`/api/aircraft/${aircraft.id}`, roleRequest("GET")),
    );
    assertEquals(currentAircraft.flightStatus, "grounded");

    await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${issue.id}/schedule`,
        roleRequest("PUT", "service_manager", {
          start: "2030-01-02T09:00:00.000Z",
          end: "2030-01-02T12:00:00.000Z",
        }),
      ),
    );
    await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${issue.id}/assignments`,
        roleRequest("PUT", "service_manager", {
          mechanicIds: ["00000000-0000-4000-8000-000000000001"],
        }),
      ),
    );
    await readJson<IssueDto>(
      await application.app.request(`/api/issues/${issue.id}/start`, roleRequest("POST")),
    );
    await readJson(
      await application.app.request(
        `/api/issues/${issue.id}/service-record/parts`,
        roleRequest("POST", "service_manager", {
          partName: "Cockpit window",
          partNumber: "WIN-100",
          oldSerialNumber: "OLD-22",
          newSerialNumber: "NEW-45",
        }),
      ),
    );
    const resolved = await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${issue.id}/resolve`,
        roleRequest("POST", "service_manager", {
          workSummary: "Replaced cockpit window and completed pressurization check.",
        }),
      ),
    );
    assertEquals(resolved.status, "resolved");
    currentAircraft = await readJson<AircraftDto>(
      await application.app.request(`/api/aircraft/${aircraft.id}`, roleRequest("GET")),
    );
    assertEquals(currentAircraft.flightStatus, "cleared_to_fly");

    const reopened = await readJson<IssueDto>(
      await application.app.request(`/api/issues/${issue.id}/reopen`, roleRequest("POST")),
    );
    assertEquals(reopened.status, "reported");
    assertEquals(reopened.scheduleStart, null);
    assertEquals(reopened.assignments.length, 1);
    const detail = await readJson<IssueDetailDto>(
      await application.app.request(`/api/issues/${issue.id}/detail`, roleRequest("GET")),
    );
    assertEquals(detail.serviceRecords.length, 1);
    assertEquals(detail.serviceRecords[0]?.parts.length, 1);
    assert(detail.events.some((event) => event.eventType === "issue_reopened"));

    const history = await readJson<AircraftDetailDto>(
      await application.app.request(`/api/aircraft/${aircraft.id}/history`, roleRequest("GET")),
    );
    assertEquals(history.serviceRecords[0]?.parts.length, 1);

    const cancelled = await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${issue.id}/cancel`,
        roleRequest("POST", "service_manager", { reason: "Repaired under warranty inspection." }),
      ),
    );
    assertEquals(cancelled.status, "cancelled");
    const closedEdit = await application.app.request(
      `/api/issues/${issue.id}`,
      roleRequest("PATCH", "service_manager", { title: "Changed after closure" }),
    );
    assertEquals(closedEdit.status, 409);
    const closedError = await closedEdit.json() as ApiErrorBody;
    assertEquals(closedError.error.code, "INVALID_TRANSITION");
    currentAircraft = await readJson<AircraftDto>(
      await application.app.request(`/api/aircraft/${aircraft.id}`, roleRequest("GET")),
    );
    assertEquals(currentAircraft.flightStatus, "cleared_to_fly");
  } finally {
    await application.close();
  }
});
