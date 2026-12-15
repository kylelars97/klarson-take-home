import { assert, assertEquals, assertRejects } from "@std/assert";
import type { TransactionSql } from "postgres";
import { migrationConnection, runtimeConnection } from "../helpers/test-database.ts";

type PolicyRole = "app_pilot" | "app_mechanic" | "app_service_manager";

const JOHN_ID = "00000000-0000-4000-8000-000000000001";
const BEN_ID = "00000000-0000-4000-8000-000000000011";

Deno.test("runtime RLS rejects unauthorized writes and protects immutable audit events", async () => {
  const sql = runtimeConnection();
  const admin = migrationConnection();
  try {
    await rejectWithCode(
      () =>
        withRole(sql, "app_pilot", JOHN_ID, async (tx) => {
          await tx`INSERT INTO aircraft (tail_number, type, make, model, year)
            VALUES (${`P${crypto.randomUUID().slice(0, 6)}`}, 'jet', 'Test', 'Policy', 2020)`;
        }),
      "42501",
    );
    await rejectWithCode(
      () =>
        withRole(sql, "app_pilot", JOHN_ID, async (tx) => {
          await tx`UPDATE issues SET schedule_start = now(), schedule_end = now() + interval '1 hour'
            WHERE id = '00000000-0000-4000-8000-000000000203'`;
        }),
      "42501",
    );
    await rejectWithCode(
      () =>
        withRole(sql, "app_mechanic", JOHN_ID, async (tx) => {
          await tx`UPDATE service_records SET work_summary = 'Unauthorized edit'
            WHERE id = '00000000-0000-4000-8000-000000000301'`;
        }),
      "42501",
    );

    const issueId = crypto.randomUUID();
    const recordId = crypto.randomUUID();
    await admin`INSERT INTO issues (
      id, aircraft_id, reporter_id, title, description, severity, status,
      observed_at, schedule_start, schedule_end
    ) VALUES (
      ${issueId}, '00000000-0000-4000-8000-000000000106',
      ${JOHN_ID}, 'RLS finalization fixture', 'Isolated RLS test fixture', 'high',
      'in_progress', now(), now(), now() + interval '1 hour'
    )`;
    await admin`INSERT INTO service_records (
      id, issue_id, cycle_number, status, work_summary, started_by
    ) VALUES (
      ${recordId}, ${issueId}, 1, 'draft', '', ${JOHN_ID}
    )`;

    let finalized: string | undefined;
    await withRole(sql, "app_mechanic", JOHN_ID, async (tx) => {
      const [row] = await tx`UPDATE service_records
        SET status = 'final', work_summary = 'Finalized by an unassigned active mechanic',
            completed_by = ${JOHN_ID}, finalized_at = now(), updated_at = now()
        WHERE id = ${recordId}
        RETURNING status`;
      finalized = row?.status;
    });
    assertEquals(finalized, "final");

    let eventId = "";
    await withRole(sql, "app_mechanic", JOHN_ID, async (tx) => {
      const [row] = await tx`INSERT INTO issue_events (issue_id, actor_id, event_type, payload)
        VALUES ('00000000-0000-4000-8000-000000000201', ${JOHN_ID}, 'issue_updated', ${
        tx.json({ test: true })
      })
        RETURNING id`;
      if (!row) throw new Error("Event insert returned no row");
      eventId = String(row.id);
    });
    await rejectWithCode(
      () =>
        withRole(sql, "app_service_manager", JOHN_ID, async (tx) => {
          await tx`UPDATE issue_events SET event_type = 'issue_cancelled' WHERE id = ${eventId}`;
        }),
      "42501",
    );
    await rejectWithCode(
      () =>
        withRole(sql, "app_service_manager", JOHN_ID, async (tx) => {
          await tx`DELETE FROM issue_events WHERE id = ${eventId}`;
        }),
      "42501",
    );
    await rejectWithCode(
      () =>
        withRole(sql, "app_mechanic", BEN_ID, async (tx) => {
          await tx`INSERT INTO issue_assignments (issue_id, mechanic_id, assigned_by)
            VALUES ('00000000-0000-4000-8000-000000000203', ${BEN_ID}, ${BEN_ID})`;
        }),
      "42501",
    );
  } finally {
    await sql.end({ timeout: 5 });
    await admin.end({ timeout: 5 });
  }
});

async function withRole(
  sql: ReturnType<typeof runtimeConnection>,
  role: PolicyRole,
  actorId: string,
  operation: (tx: TransactionSql) => Promise<void>,
): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`SELECT set_config('app.actor_id', ${actorId}, true)`;
    await tx.unsafe(`SET LOCAL ROLE ${role}`);
    await operation(tx);
  });
}

async function rejectWithCode(operation: () => PromiseLike<unknown>, code: string): Promise<void> {
  const error = await assertRejects(operation);
  assert(
    typeof error === "object" && error !== null && "code" in error && error.code === code,
    `Expected SQL error ${code}`,
  );
}
