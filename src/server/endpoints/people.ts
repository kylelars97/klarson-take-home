import type { Hono } from "hono";
import type { PeopleServiceContract } from "../services/people.ts";
import type { AppEnv } from "./libs/middleware.ts";
import { createRouter, currentActor } from "./libs/router.ts";
import {
  jsonValidator,
  paramValidator,
  peopleCreateSchema,
  peopleQuerySchema,
  peopleUpdateSchema,
  personIdParams,
  queryValidator,
} from "./schemas.ts";

export function createPeopleRoutes(service: PeopleServiceContract): Hono<AppEnv> {
  const routes = createRouter();
  routes.get("/", queryValidator(peopleQuerySchema), async (context) => {
    const query = context.req.valid("query");
    return context.json(
      await service.list(
        currentActor(context),
        {
          query: query.query,
          role: query.role,
          active: query.active === undefined ? undefined : query.active === "true",
        },
        { page: query.page, pageSize: query.pageSize },
      ),
    );
  });
  routes.post(
    "/",
    jsonValidator(peopleCreateSchema),
    async (context) =>
      context.json(await service.create(currentActor(context), context.req.valid("json")), 201),
  );
  routes.patch(
    "/:personId",
    paramValidator(personIdParams),
    jsonValidator(peopleUpdateSchema),
    async (context) =>
      context.json(
        await service.update(
          currentActor(context),
          context.req.param("personId"),
          context.req.valid("json"),
        ),
      ),
  );
  return routes;
}
