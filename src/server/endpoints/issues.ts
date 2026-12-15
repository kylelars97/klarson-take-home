import type { Hono } from "hono";
import type { IssueServiceContract } from "../services/issues.ts";
import type { AppEnv } from "./libs/middleware.ts";
import { createRouter, currentActor } from "./libs/router.ts";
import {
  assignmentsSchema,
  cancelSchema,
  issueCreateSchema,
  issueIdParams,
  issueQuerySchema,
  issueUpdateSchema,
  jsonValidator,
  paramValidator,
  queryValidator,
  resolveSchema,
  scheduleSchema,
} from "./schemas.ts";

export function createIssueRoutes(service: IssueServiceContract): Hono<AppEnv> {
  const routes = createRouter();
  routes.get("/", queryValidator(issueQuerySchema), async (context) => {
    const query = context.req.valid("query");
    return context.json(
      await service.list(
        currentActor(context),
        {
          query: query.query,
          status: query.status,
          severity: query.severity,
          aircraftId: query.aircraftId,
          assigneeId: query.assigneeId,
          unscheduled: query.unscheduled === undefined ? undefined : query.unscheduled === "true",
        },
        { page: query.page, pageSize: query.pageSize },
      ),
    );
  });
  routes.post(
    "/",
    jsonValidator(issueCreateSchema),
    async (context) =>
      context.json(await service.create(currentActor(context), context.req.valid("json")), 201),
  );
  routes.get(
    "/:issueId",
    paramValidator(issueIdParams),
    async (context) =>
      context.json(await service.get(currentActor(context), context.req.param("issueId"))),
  );
  routes.get(
    "/:issueId/detail",
    paramValidator(issueIdParams),
    async (context) =>
      context.json(await service.detail(currentActor(context), context.req.param("issueId"))),
  );
  routes.patch(
    "/:issueId",
    paramValidator(issueIdParams),
    jsonValidator(issueUpdateSchema),
    async (context) =>
      context.json(
        await service.update(
          currentActor(context),
          context.req.param("issueId"),
          context.req.valid("json"),
        ),
      ),
  );
  routes.put(
    "/:issueId/schedule",
    paramValidator(issueIdParams),
    jsonValidator(scheduleSchema),
    async (context) =>
      context.json(
        await service.setSchedule(
          currentActor(context),
          context.req.param("issueId"),
          context.req.valid("json"),
        ),
      ),
  );
  routes.delete(
    "/:issueId/schedule",
    paramValidator(issueIdParams),
    async (context) =>
      context.json(
        await service.removeSchedule(currentActor(context), context.req.param("issueId")),
      ),
  );
  routes.put(
    "/:issueId/assignments",
    paramValidator(issueIdParams),
    jsonValidator(assignmentsSchema),
    async (context) =>
      context.json(
        await service.setAssignments(
          currentActor(context),
          context.req.param("issueId"),
          context.req.valid("json"),
        ),
      ),
  );
  routes.post(
    "/:issueId/start",
    paramValidator(issueIdParams),
    async (context) =>
      context.json(await service.start(currentActor(context), context.req.param("issueId"))),
  );
  routes.post(
    "/:issueId/cancel",
    paramValidator(issueIdParams),
    jsonValidator(cancelSchema),
    async (context) =>
      context.json(
        await service.cancel(
          currentActor(context),
          context.req.param("issueId"),
          context.req.valid("json"),
        ),
      ),
  );
  routes.post(
    "/:issueId/reopen",
    paramValidator(issueIdParams),
    async (context) =>
      context.json(await service.reopen(currentActor(context), context.req.param("issueId"))),
  );
  routes.post(
    "/:issueId/resolve",
    paramValidator(issueIdParams),
    jsonValidator(resolveSchema),
    async (context) =>
      context.json(
        await service.resolve(
          currentActor(context),
          context.req.param("issueId"),
          context.req.valid("json"),
        ),
      ),
  );
  return routes;
}
