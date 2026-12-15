import { ConsoleHandler, getLogger, setup } from "@std/log";
import postgres, { type TransactionSql } from "postgres";
import { migrationDatabaseUrl } from "./client.ts";
import {
  aircraftEventSeed,
  aircraftSeed,
  assignmentSeed,
  issueEventSeed,
  issueSeed,
  partSeed,
  peopleSeed,
  serviceRecordSeed,
} from "./seed-data.ts";

async function seedPeople(tx: TransactionSql) {
  for (const person of peopleSeed) {
    await tx`INSERT INTO people (id, name, role, active, created_at, updated_at)
      VALUES (${person.id}, ${person.name}, ${person.role}, ${person.active}, ${person.createdAt}, ${person.updatedAt})
      ON CONFLICT (id) DO NOTHING`;
  }
}

async function seedAircraft(tx: TransactionSql) {
  for (const aircraft of aircraftSeed) {
    await tx`INSERT INTO aircraft (id, tail_number, type, make, model, year, lifecycle, created_at, updated_at)
      VALUES (${aircraft.id}, ${aircraft.tailNumber}, ${aircraft.type}, ${aircraft.make}, ${aircraft.model}, ${aircraft.year}, ${aircraft.lifecycle}, ${aircraft.createdAt}, ${aircraft.updatedAt})
      ON CONFLICT (id) DO NOTHING`;
  }
  for (const event of aircraftEventSeed) {
    await tx`INSERT INTO aircraft_events (id, aircraft_id, actor_id, event_type, payload, created_at)
      VALUES (${event.id}, ${event.aircraftId}, ${event.actorId}, ${event.eventType}, ${
      tx.json(event.payload)
    }, ${event.createdAt})
      ON CONFLICT (id) DO NOTHING`;
  }
}

async function seedIssues(tx: TransactionSql) {
  for (const issue of issueSeed) {
    await tx`INSERT INTO issues (id, aircraft_id, reporter_id, title, description, component, severity, status, observed_at, schedule_start, schedule_end, cancellation_reason, created_at, updated_at)
      VALUES (${issue.id}, ${issue.aircraftId}, ${issue.reporterId}, ${issue.title}, ${issue.description}, ${issue.component}, ${issue.severity}, ${issue.status}, ${issue.observedAt}, ${issue.scheduleStart}, ${issue.scheduleEnd}, ${issue.cancellationReason}, ${issue.createdAt}, ${issue.updatedAt})
      ON CONFLICT (id) DO NOTHING`;
  }
  for (const assignment of assignmentSeed) {
    await tx`INSERT INTO issue_assignments (issue_id, mechanic_id, assigned_by, assigned_at)
      VALUES (${assignment.issueId}, ${assignment.mechanicId}, ${assignment.assignedBy}, ${assignment.assignedAt})
      ON CONFLICT (issue_id, mechanic_id) DO NOTHING`;
  }
  for (const event of issueEventSeed) {
    await tx`INSERT INTO issue_events (id, issue_id, actor_id, event_type, payload, created_at)
      VALUES (${event.id}, ${event.issueId}, ${event.actorId}, ${event.eventType}, ${
      tx.json(event.payload)
    }, ${event.createdAt})
      ON CONFLICT (id) DO NOTHING`;
  }
}

async function seedServiceRecords(tx: TransactionSql) {
  for (const record of serviceRecordSeed) {
    await tx`INSERT INTO service_records (id, issue_id, cycle_number, status, work_summary, started_by, started_at, completed_by, finalized_at, updated_at)
      VALUES (${record.id}, ${record.issueId}, ${record.cycleNumber}, ${record.status}, ${record.workSummary}, ${record.startedBy}, ${record.startedAt}, ${record.completedBy}, ${record.finalizedAt}, ${record.updatedAt})
      ON CONFLICT (id) DO NOTHING`;
  }
  for (const part of partSeed) {
    await tx`INSERT INTO replaced_parts (id, service_record_id, part_name, part_number, old_serial_number, new_serial_number, created_at)
      VALUES (${part.id}, ${part.serviceRecordId}, ${part.partName}, ${part.partNumber}, ${part.oldSerialNumber}, ${part.newSerialNumber}, ${part.createdAt})
      ON CONFLICT (id) DO NOTHING`;
  }
}

const url = migrationDatabaseUrl();
const sql = postgres(url, { max: 1, onnotice: () => undefined });
setup({
  handlers: { console: new ConsoleHandler("INFO") },
  loggers: { seed: { level: "INFO", handlers: ["console"] } },
});

try {
  await sql.begin(async (tx) => {
    await seedPeople(tx);
    await seedAircraft(tx);
    await seedIssues(tx);
    await seedServiceRecords(tx);
  });
  getLogger("seed").info("Seed data is ready", {
    demoPersonId: "00000000-0000-4000-8000-000000000001",
  });
} finally {
  await sql.end();
}
