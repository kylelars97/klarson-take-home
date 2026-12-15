import { assert, assertEquals } from "@std/assert";
import type { AircraftDto } from "../../src/models/aircraft.ts";
import type { IssueDto } from "../../src/models/issues.ts";
import type { ProfileDto } from "../../src/models/people.ts";
import type { ServiceRecordDto } from "../../src/models/service-records.ts";
import { createTestApplication, readJson, roleRequest } from "../helpers/test-app.ts";

Deno.test("acting-role cookie changes permissions without changing John's identity", async () => {
  const application = createTestApplication();
  try {
    const profileResponse = await application.app.request(
      "/api/profile",
      roleRequest("PATCH", "service_manager", { actingRole: "mechanic" }),
    );
    const profile = await readJson<ProfileDto>(profileResponse);
    assertEquals(profile.actingRole, "mechanic");
    assertEquals(profile.person.role, "mechanic");
    assert(profile.person.name === "John Smith");
    const setCookie = profileResponse.headers.get("set-cookie");
    if (!setCookie) throw new Error("Expected acting-role cookie");
    const mechanicCookie = setCookie.split(";")[0] ?? "";

    const deniedAircraft = await application.app.request(
      "/api/aircraft",
      {
        method: "POST",
        headers: { "content-type": "application/json", cookie: mechanicCookie },
        body: JSON.stringify({
          tailNumber: `X${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          type: "jet",
          make: "Test",
          model: "Denied",
          year: 2020,
        }),
      },
    );
    assertEquals(deniedAircraft.status, 403);

    const aircraft = await readJson<AircraftDto>(
      await application.app.request(
        "/api/aircraft",
        roleRequest("POST", "service_manager", {
          tailNumber: `P${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          type: "helicopter",
          make: "Bell",
          model: "429",
          year: 2021,
        }),
      ),
    );
    const issue = await readJson<IssueDto>(
      await application.app.request(
        "/api/issues",
        roleRequest("POST", "service_manager", {
          aircraftId: aircraft.id,
          title: "Hydraulic line chafe",
          description: "Chafe observed during scheduled inspection.",
          severity: "medium",
          observedAt: "2032-01-01T09:00:00.000Z",
        }),
      ),
    );
    await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${issue.id}/schedule`,
        roleRequest("PUT", "service_manager", {
          start: "2032-01-02T09:00:00.000Z",
          end: "2032-01-02T11:00:00.000Z",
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
    const editedIssue = await application.app.request(
      `/api/issues/${issue.id}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: mechanicCookie },
        body: JSON.stringify({ component: "main hydraulic line" }),
      },
    );
    assertEquals(editedIssue.status, 200);
    const editedDraft = await application.app.request(
      `/api/issues/${issue.id}/service-record`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: mechanicCookie },
        body: JSON.stringify({ workSummary: "Inspected and replaced chafed hydraulic line." }),
      },
    );
    const draft = await readJson<ServiceRecordDto>(editedDraft);
    assertEquals(draft.workSummary, "Inspected and replaced chafed hydraulic line.");

    const deniedSchedule = await application.app.request(
      `/api/issues/${issue.id}/schedule`,
      {
        method: "PUT",
        headers: { "content-type": "application/json", cookie: mechanicCookie },
        body: JSON.stringify({
          start: "2032-01-03T09:00:00.000Z",
          end: "2032-01-03T11:00:00.000Z",
        }),
      },
    );
    assertEquals(deniedSchedule.status, 403);
  } finally {
    await application.close();
  }
});
