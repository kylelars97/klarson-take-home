import { getLogger } from "@std/log";
import type { Hono } from "hono";
import { createDatabase, type DatabaseHandle, runtimeDatabaseUrl } from "../../src/db/client.ts";
import { createApplication } from "../../src/server/app.ts";
import { createApplicationContainer } from "../../src/server/container.ts";
import type { AppEnv } from "../../src/server/endpoints/libs/middleware.ts";

export interface TestApplication {
  app: Hono<AppEnv>;
  close(): Promise<void>;
}

export function createTestApplication(): TestApplication {
  const database: DatabaseHandle = createDatabase(runtimeDatabaseUrl());
  const dependencies = createApplicationContainer(database.db, getLogger("test"));
  const app = createApplication(dependencies, getLogger("test"));
  return {
    app,
    close: () => database.client.end({ timeout: 5 }),
  };
}

export async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`Expected success but received ${response.status}: ${await response.text()}`);
  }
  return await response.json() as T;
}

export function jsonRequest(body: unknown, role = "service_manager"): RequestInit {
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `acting_role=${role}`,
    },
    body: JSON.stringify(body),
  };
}

export function roleRequest(method: string, role = "service_manager", body?: unknown): RequestInit {
  const headers: Record<string, string> = { cookie: `acting_role=${role}` };
  if (body !== undefined) headers["content-type"] = "application/json";
  return {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
}
