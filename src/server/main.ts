import { createDatabase, runtimeDatabaseUrl } from "../db/client.ts";
import { createApplication } from "./app.ts";
import { createApplicationContainer } from "./container.ts";
import { configureLogging } from "./libs/logger.ts";

const logger = configureLogging();
const database = createDatabase(runtimeDatabaseUrl());
const dependencies = createApplicationContainer(database.db, logger);
const app = createApplication(dependencies, logger);
const port = Number(Deno.env.get("PORT") ?? "8000");

logger.info("server.starting", { port });
const server = Deno.serve({ port }, app.fetch);

async function shutdown(): Promise<void> {
  logger.info("server.stopping");
  await server.shutdown();
  await database.client.end({ timeout: 5 });
  Deno.exit(0);
}

Deno.addSignalListener("SIGINT", () => void shutdown());
Deno.addSignalListener("SIGTERM", () => void shutdown());
