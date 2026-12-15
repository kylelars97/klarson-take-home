import type { Hono } from "hono";
import type { ReportingServiceContract } from "../services/reporting.ts";
import type { AppEnv } from "./libs/middleware.ts";
import { createRouter, currentActor } from "./libs/router.ts";
import { calendarQuerySchema, dashboardQuerySchema, queryValidator } from "./schemas.ts";

export function createReportingRoutes(service: ReportingServiceContract): Hono<AppEnv> {
  const routes = createRouter();
  routes.get("/dashboard", queryValidator(dashboardQuerySchema), async (context) => {
    const query = context.req.valid("query");
    return context.json(
      await service.dashboard(currentActor(context), {
        aircraft: { page: query.aircraftPage, pageSize: query.aircraftPageSize },
        triage: { page: query.triagePage, pageSize: query.triagePageSize },
      }),
    );
  });
  routes.get("/calendar", queryValidator(calendarQuerySchema), async (context) => {
    const query = context.req.valid("query");
    return context.json(await service.calendar(currentActor(context), query));
  });
  return routes;
}
