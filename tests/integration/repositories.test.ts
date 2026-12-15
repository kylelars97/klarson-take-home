import { assert, assertEquals, assertRejects } from "@std/assert";
import type { AircraftDetailDto, AircraftDto } from "../../src/models/aircraft.ts";
import { migrationConnection } from "../helpers/test-database.ts";
import { createTestApplication, readJson, roleRequest } from "../helpers/test-app.ts";

Deno.test("aircraft history preserves prior tail numbers and lifecycle events", async () => {
  const application = createTestApplication();
  try {
    const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
    const aircraft = await readJson<AircraftDto>(
      await application.app.request(
        "/api/aircraft",
        roleRequest("POST", "service_manager", {
          tailNumber: `H${suffix}`,
          type: "helicopter",
          make: "Airbus",
          model: "H130",
          year: 2020,
        }),
      ),
    );
    const updated = await readJson<AircraftDto>(
      await application.app.request(
        `/api/aircraft/${aircraft.id}`,
        roleRequest("PATCH", "service_manager", { tailNumber: `J${suffix}` }),
      ),
    );
    assertEquals(updated.tailNumber, `J${suffix}`);
    const detail = await readJson<AircraftDetailDto>(
      await application.app.request(`/api/aircraft/${aircraft.id}/history`, roleRequest("GET")),
    );
    const updateEvent = detail.events.find((event) => event.eventType === "aircraft_updated");
    assertEquals(
      typeof updateEvent?.payload === "object" && updateEvent.payload !== null
        ? ("previous" in updateEvent.payload ? updateEvent.payload.previous : undefined)
        : undefined,
      {
        tailNumber: `H${suffix}`,
        type: "helicopter",
        make: "Airbus",
        model: "H130",
        year: 2020,
        lifecycle: "active",
      },
    );
  } finally {
    await application.close();
  }
});

Deno.test("database constraints reject invalid schedules and blank replaced-part fields", async () => {
  const sql = migrationConnection();
  try {
    await rejectWithCode(async () => {
      await sql`INSERT INTO issues (
        aircraft_id, reporter_id, title, description, severity, status,
        observed_at, schedule_start, schedule_end
      ) VALUES (
        '00000000-0000-4000-8000-000000000101',
        '00000000-0000-4000-8000-000000000001',
        'Constraint test', 'Invalid schedule test', 'medium', 'scheduled',
        now(), now(), now() - interval '1 hour'
      )`;
    }, "23514");
    await rejectWithCode(async () => {
      await sql`INSERT INTO replaced_parts (
        service_record_id, part_name, part_number, old_serial_number, new_serial_number
      ) VALUES (
        '00000000-0000-4000-8000-000000000301', ' ', 'PN-1', 'OLD', 'NEW'
      )`;
    }, "23514");
  } finally {
    await sql.end({ timeout: 5 });
  }
});

async function rejectWithCode(operation: () => PromiseLike<unknown>, code: string): Promise<void> {
  const error = await assertRejects(operation);
  assert(
    typeof error === "object" && error !== null && "code" in error && error.code === code,
    `Expected SQL error ${code}`,
  );
}
