import { Hono } from "hono";
import { serveStatic } from "hono/deno";
import type { Logger } from "@std/log";
import { createApi } from "./endpoints/api.ts";
import { createErrorHandler } from "./endpoints/libs/error-handler.ts";
import type { AppEnv } from "./endpoints/libs/middleware.ts";
import type { ApplicationContainer } from "./container.ts";

export function createApplication(
  dependencies: ApplicationContainer,
  logger: Logger,
): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  const clientRoot = Deno.env.get("CLIENT_DIR") ?? "dist/client";
  app.onError(createErrorHandler(logger));
  app.route("/api", createApi(dependencies, logger));
  app.use("*", serveStatic({ root: clientRoot }));
  app.get("*", serveStatic({ root: clientRoot, path: "index.html" }));
  return app;
}
