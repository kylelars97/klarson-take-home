import type { Hono } from "hono";
import type { AircraftServiceContract } from "../services/aircraft.ts";
import type { AppEnv } from "./libs/middleware.ts";
import { createRouter, currentActor } from "./libs/router.ts";
import {
  aircraftCreateSchema,
  aircraftIdParams,
  aircraftQuerySchema,
  aircraftUpdateSchema,
  jsonValidator,
  paramValidator,
  queryValidator,
} from "./schemas.ts";

export function createAircraftRoutes(service: AircraftServiceContract): Hono<AppEnv> {
  const routes = createRouter();
  routes.get("/", queryValidator(aircraftQuerySchema), async (context) => {
    const { page, pageSize, ...filters } = context.req.valid("query");
    return context.json(
      await service.list(currentActor(context), filters, { page, pageSize }),
    );
  });
  routes.post(
    "/",
    jsonValidator(aircraftCreateSchema),
    async (context) =>
      context.json(await service.create(currentActor(context), context.req.valid("json")), 201),
  );
  routes.get(
    "/:aircraftId",
    paramValidator(aircraftIdParams),
    async (context) =>
      context.json(await service.get(currentActor(context), context.req.param("aircraftId"))),
  );
  routes.get(
    "/:aircraftId/history",
    paramValidator(aircraftIdParams),
    async (context) =>
      context.json(await service.detail(currentActor(context), context.req.param("aircraftId"))),
  );
  routes.patch(
    "/:aircraftId",
    paramValidator(aircraftIdParams),
    jsonValidator(aircraftUpdateSchema),
    async (context) =>
      context.json(
        await service.update(
          currentActor(context),
          context.req.param("aircraftId"),
          context.req.valid("json"),
        ),
      ),
  );
  return routes;
}
