import { assertEquals } from "@std/assert";
import type { AircraftDto } from "../../src/models/aircraft.ts";
import type { IssueDto } from "../../src/models/issues.ts";
import type { Paginated } from "../../src/models/pagination.ts";
import type { PersonDto } from "../../src/models/people.ts";
import type { DashboardDto } from "../../src/models/reporting.ts";
import { createTestApplication, readJson, roleRequest } from "../helpers/test-app.ts";

Deno.test("list endpoints paginate in the database query and report totals", async () => {
  const application = createTestApplication();
  try {
    const aircraft = await readJson<Paginated<AircraftDto>>(
      await application.app.request("/api/aircraft?page=2&pageSize=2", roleRequest("GET")),
    );
    assertEquals(aircraft.items.length, 2);
    assertEquals(aircraft.pagination.page, 2);
    assertEquals(aircraft.pagination.pageSize, 2);
    assertEquals(aircraft.pagination.total >= 6, true);
    assertEquals(aircraft.pagination.totalPages >= 3, true);

    const issues = await readJson<Paginated<IssueDto>>(
      await application.app.request("/api/issues?page=1&pageSize=3", roleRequest("GET")),
    );
    assertEquals(issues.items.length, 3);
    assertEquals(issues.pagination.page, 1);
    assertEquals(issues.pagination.total >= 10, true);

    const dashboard = await readJson<DashboardDto>(
      await application.app.request(
        "/api/dashboard?aircraftPage=2&aircraftPageSize=2&triagePage=1&triagePageSize=2",
        roleRequest("GET"),
      ),
    );
    assertEquals(dashboard.aircraft.items.length, 2);
    assertEquals(dashboard.aircraft.pagination.page, 2);
    assertEquals(dashboard.triage.items.length, 2);
    assertEquals(dashboard.triage.pagination.page, 1);

    const people = await readJson<Paginated<PersonDto>>(
      await application.app.request("/api/people?page=2&pageSize=2", roleRequest("GET")),
    );
    assertEquals(people.items.length, 2);
    assertEquals(people.pagination.page, 2);
    assertEquals(people.pagination.total >= 7, true);

    const issueSearch = await readJson<Paginated<IssueDto>>(
      await application.app.request(
        "/api/issues?query=delamination",
        roleRequest("GET"),
      ),
    );
    assertEquals(issueSearch.items.length, 1);
    assertEquals(issueSearch.items[0]?.title, "Main rotor blade delamination");

    const peopleSearch = await readJson<Paginated<PersonDto>>(
      await application.app.request("/api/people?query=Nguyen", roleRequest("GET")),
    );
    assertEquals(peopleSearch.items.length, 1);
    assertEquals(peopleSearch.items[0]?.name, "Alice Nguyen");
  } finally {
    await application.close();
  }
});
