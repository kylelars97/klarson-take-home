import { defineConfig } from "npm:drizzle-kit@^0.31.0";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/*.sql.ts",
  out: "./src/db/migrations",
  dbCredentials: {
    url: Deno.env.get("MIGRATION_DATABASE_URL") ?? "postgres://localhost:5432/aircraft_maintenance",
  },
  casing: "snake_case",
  strict: true,
  verbose: true,
});
