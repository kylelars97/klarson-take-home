import type { Hono } from "hono";
import type { Logger } from "@std/log";
import type { UnitOfWork } from "../libs/database.ts";
import type { PeopleRepository } from "../repositories/people.ts";
import type { AircraftServiceContract } from "../services/aircraft.ts";
import type { IssueServiceContract } from "../services/issues.ts";
import type { PeopleServiceContract } from "../services/people.ts";
import type { ProfileServiceContract } from "../services/profile.ts";
import type { ReportingServiceContract } from "../services/reporting.ts";
import type { ServiceRecordServiceContract } from "../services/service-records.ts";
import { createAircraftRoutes } from "./aircraft.ts";
import { createErrorHandler } from "./libs/error-handler.ts";
import { createRouter } from "./libs/router.ts";
import { createIssueRoutes } from "./issues.ts";
import { type AppEnv, createActorMiddleware, createRequestMiddleware } from "./libs/middleware.ts";
import { createPeopleRoutes } from "./people.ts";
import { createProfileRoutes } from "./profile.ts";
import { createReportingRoutes } from "./reporting.ts";
import { createServiceRecordRoutes } from "./service-records.ts";

export interface ApiDependencies {
  unitOfWork: UnitOfWork;
  peopleRepository: PeopleRepository;
  profile: ProfileServiceContract;
  reporting: ReportingServiceContract;
  aircraft: AircraftServiceContract;
  issues: IssueServiceContract;
  serviceRecords: ServiceRecordServiceContract;
  people: PeopleServiceContract;
}

export function createApi(dependencies: ApiDependencies, logger: Logger): Hono<AppEnv> {
  const api = createRouter();
  api.onError(createErrorHandler(logger));
  api.use("*", createRequestMiddleware(logger));
  api.get("/health", (context) => context.json({ status: "ok" }));
  api.use("*", createActorMiddleware(dependencies.unitOfWork, dependencies.peopleRepository));
  api.route("/profile", createProfileRoutes(dependencies.profile));
  api.route("/", createReportingRoutes(dependencies.reporting));
  api.route("/aircraft", createAircraftRoutes(dependencies.aircraft));
  api.route("/issues", createIssueRoutes(dependencies.issues));
  api.route(
    "/issues/:issueId/service-record",
    createServiceRecordRoutes(dependencies.serviceRecords),
  );
  api.route("/people", createPeopleRoutes(dependencies.people));
  api.notFound((context) =>
    context.json({
      error: { code: "NOT_FOUND", message: "API route was not found." },
    }, 404)
  );
  return api;
}
