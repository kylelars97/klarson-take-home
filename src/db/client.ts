import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";

export type Database = PostgresJsDatabase;
export type DbTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export interface DatabaseHandle {
  db: Database;
  client: Sql;
}

export function createDatabase(connectionString: string): DatabaseHandle {
  const client = postgres(connectionString, { max: 10, onnotice: () => undefined });
  return { db: drizzle(client), client };
}

export function runtimeDatabaseUrl(): string {
  const url = Deno.env.get("DATABASE_URL");
  if (!url) throw new Error("DATABASE_URL is required");
  return url;
}

export function migrationDatabaseUrl(): string {
  const url = Deno.env.get("MIGRATION_DATABASE_URL");
  if (!url) throw new Error("MIGRATION_DATABASE_URL is required");
  return url;
}
