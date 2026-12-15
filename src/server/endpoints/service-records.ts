import type { Hono } from "hono";
import type { ServiceRecordServiceContract } from "../services/service-records.ts";
import type { AppEnv } from "./libs/middleware.ts";
import { createRouter, currentActor } from "./libs/router.ts";
import {
  issueIdParams,
  jsonValidator,
  paramValidator,
  partCreateSchema,
  partParams,
  partUpdateSchema,
  serviceRecordSchema,
} from "./schemas.ts";

export function createServiceRecordRoutes(service: ServiceRecordServiceContract): Hono<AppEnv> {
  const routes = createRouter();
  routes.patch(
    "/",
    paramValidator(issueIdParams),
    jsonValidator(serviceRecordSchema),
    async (context) =>
      context.json(
        await service.updateDraft(
          currentActor(context),
          context.req.valid("param").issueId,
          context.req.valid("json"),
        ),
      ),
  );
  routes.post(
    "/parts",
    paramValidator(issueIdParams),
    jsonValidator(partCreateSchema),
    async (context) =>
      context.json(
        await service.addPart(
          currentActor(context),
          context.req.valid("param").issueId,
          context.req.valid("json"),
        ),
        201,
      ),
  );
  routes.patch(
    "/parts/:partId",
    paramValidator(partParams),
    jsonValidator(partUpdateSchema),
    async (context) =>
      context.json(
        await service.updatePart(
          currentActor(context),
          context.req.valid("param").issueId,
          context.req.valid("param").partId,
          context.req.valid("json"),
        ),
      ),
  );
  routes.delete("/parts/:partId", paramValidator(partParams), async (context) => {
    await service.deletePart(
      currentActor(context),
      context.req.valid("param").issueId,
      context.req.valid("param").partId,
    );
    return context.body(null, 204);
  });
  return routes;
}
