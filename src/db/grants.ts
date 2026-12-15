import { ConsoleHandler, getLogger, setup } from "@std/log";
import postgres from "postgres";
import { migrationDatabaseUrl } from "./client.ts";

const sql = postgres(migrationDatabaseUrl(), { max: 1, onnotice: () => undefined });
setup({
  handlers: { console: new ConsoleHandler("INFO") },
  loggers: { grants: { level: "INFO", handlers: ["console"] } },
});

try {
  await sql.begin(async (tx) => {
    await tx`GRANT USAGE ON SCHEMA public TO app_readonly, app_pilot, app_mechanic, app_service_manager`;
    await tx`GRANT SELECT ON ALL TABLES IN SCHEMA public TO app_readonly, app_pilot, app_mechanic, app_service_manager`;
    await tx`GRANT INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_service_manager`;
    await tx`GRANT INSERT ON issues, issue_events, aircraft_events TO app_pilot, app_mechanic`;
    await tx`GRANT UPDATE ON issues TO app_mechanic`;
    await tx`GRANT INSERT, UPDATE ON service_records TO app_mechanic`;
    await tx`GRANT INSERT, UPDATE, DELETE ON replaced_parts TO app_mechanic`;
    await tx`GRANT INSERT ON service_records TO app_service_manager`;
    await tx`GRANT INSERT ON issue_events, aircraft_events TO app_pilot, app_mechanic, app_service_manager`;
    await tx`REVOKE UPDATE, DELETE ON issue_events, aircraft_events FROM app_pilot, app_mechanic, app_service_manager`;
    await tx`REVOKE DELETE ON people, aircraft, issues, service_records FROM app_service_manager`;
    await tx`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_pilot, app_mechanic, app_service_manager`;
    await tx`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO app_readonly, app_pilot, app_mechanic, app_service_manager`;
    await tx`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT INSERT, UPDATE, DELETE ON TABLES TO app_service_manager`;
  });
  getLogger("grants").info("Runtime database grants are ready");
} finally {
  await sql.end();
}
