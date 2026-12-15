import { assertEquals } from "@std/assert";
import type { AircraftDto } from "../../src/models/aircraft.ts";
import type { ApiErrorBody } from "../../src/models/api.ts";
import type { IssueDto } from "../../src/models/issues.ts";
import type { Paginated } from "../../src/models/pagination.ts";
import type { PersonDto } from "../../src/models/people.ts";
import { createTestApplication, readJson, roleRequest } from "../helpers/test-app.ts";

Deno.test("mechanic deactivation removes only unresolved assignments and retirement stays guarded", async () => {
  const application = createTestApplication();
  try {
    const aircraft = await readJson<AircraftDto>(
      await application.app.request(
        "/api/aircraft",
        roleRequest("POST", "service_manager", {
          tailNumber: `D${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          type: "jet",
          make: "Cessna",
          model: "Latitude",
          year: 2023,
        }),
      ),
    );
    const mechanic = await readJson<PersonDto>(
      await application.app.request(
        "/api/people",
        roleRequest("POST", "service_manager", {
          name: `Test Mechanic ${crypto.randomUUID().slice(0, 4)}`,
          role: "mechanic",
        }),
      ),
    );
    const issueIds: string[] = [];
    for (const title of ["Avionics fan noise", "Cabin panel rattle"]) {
      const issue = await readJson<IssueDto>(
        await application.app.request(
          "/api/issues",
          roleRequest("POST", "service_manager", {
            aircraftId: aircraft.id,
            title,
            description: `${title} observed during ground checks.`,
            severity: "low",
            observedAt: "2031-01-01T09:00:00.000Z",
          }),
        ),
      );
      issueIds.push(issue.id);
      await readJson<IssueDto>(
        await application.app.request(
          `/api/issues/${issue.id}/schedule`,
          roleRequest("PUT", "service_manager", {
            start: "2031-01-02T09:00:00.000Z",
            end: "2031-01-02T10:00:00.000Z",
          }),
        ),
      );
      await readJson<IssueDto>(
        await application.app.request(
          `/api/issues/${issue.id}/assignments`,
          roleRequest("PUT", "service_manager", { mechanicIds: [mechanic.id] }),
        ),
      );
    }
    const firstIssue = issueIds[0];
    if (!firstIssue) throw new Error("Expected first issue");
    await readJson<IssueDto>(
      await application.app.request(`/api/issues/${firstIssue}/start`, roleRequest("POST")),
    );
    await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${firstIssue}/resolve`,
        roleRequest("POST", "service_manager", { workSummary: "Replaced the avionics fan." }),
      ),
    );
    const deactivated = await readJson<PersonDto>(
      await application.app.request(
        `/api/people/${mechanic.id}`,
        roleRequest("PATCH", "service_manager", { active: false }),
      ),
    );
    assertEquals(deactivated.active, false);
    const assignedIssues = await readJson<Paginated<IssueDto>>(
      await application.app.request(
        `/api/issues?assigneeId=${mechanic.id}`,
        roleRequest("GET"),
      ),
    );
    assertEquals(assignedIssues.items.length, 1);
    assertEquals(assignedIssues.items[0]?.status, "resolved");

    const blockedRetirement = await application.app.request(
      `/api/aircraft/${aircraft.id}`,
      roleRequest("PATCH", "service_manager", { lifecycle: "retired" }),
    );
    assertEquals(blockedRetirement.status, 409);
    const retirementError = await blockedRetirement.json() as ApiErrorBody;
    assertEquals(retirementError.error.code, "RETIREMENT_BLOCKED");

    const secondIssue = issueIds[1];
    if (!secondIssue) throw new Error("Expected second issue");
    await readJson<IssueDto>(
      await application.app.request(
        `/api/issues/${secondIssue}/cancel`,
        roleRequest("POST", "service_manager", { reason: "Cosmetic issue deferred." }),
      ),
    );
    const retired = await readJson<AircraftDto>(
      await application.app.request(
        `/api/aircraft/${aircraft.id}`,
        roleRequest("PATCH", "service_manager", { lifecycle: "retired" }),
      ),
    );
    assertEquals(retired.lifecycle, "retired");

    const selfDeactivation = await application.app.request(
      "/api/people/00000000-0000-4000-8000-000000000001",
      roleRequest("PATCH", "service_manager", { active: false }),
    );
    assertEquals(selfDeactivation.status, 403);
  } finally {
    await application.close();
  }
});
