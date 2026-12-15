import postgres, { type Sql } from "postgres";

export function runtimeConnection(): Sql {
  const url = Deno.env.get("DATABASE_URL");
  if (!url) throw new Error("DATABASE_URL is required for integration tests");
  return postgres(url, { max: 2, onnotice: () => undefined });
}

export function migrationConnection(): Sql {
  const url = Deno.env.get("MIGRATION_DATABASE_URL");
  if (!url) throw new Error("MIGRATION_DATABASE_URL is required for integration tests");
  return postgres(url, { max: 2, onnotice: () => undefined });
}
