import "reflect-metadata";
import { container, type DependencyContainer } from "tsyringe";
import type { Database } from "../db/client.ts";
import type { ApiDependencies } from "./endpoints/api.ts";
import { DATABASE, DrizzleUnitOfWork, UNIT_OF_WORK } from "./libs/database.ts";
import { LOGGER } from "./libs/logger.ts";
import { AIRCRAFT_REPOSITORY } from "./repositories/aircraft.ts";
import { CALENDAR_REPOSITORY } from "./repositories/calendar.ts";
import { DrizzleAircraftRepository } from "./repositories/drizzle/aircraft.ts";
import { DrizzleCalendarRepository } from "./repositories/drizzle/calendar.ts";
import { DrizzleIssueRepository } from "./repositories/drizzle/issues.ts";
import { DrizzlePeopleRepository } from "./repositories/drizzle/people.ts";
import { DrizzleServiceRecordRepository } from "./repositories/drizzle/service-records.ts";
import { ISSUE_REPOSITORY } from "./repositories/issues.ts";
import { PEOPLE_REPOSITORY } from "./repositories/people.ts";
import { SERVICE_RECORD_REPOSITORY } from "./repositories/service-records.ts";
import { AIRCRAFT_SERVICE, AircraftService } from "./services/aircraft.ts";
import { ISSUE_SERVICE, IssueService } from "./services/issues.ts";
import { PEOPLE_SERVICE, PeopleService } from "./services/people.ts";
import { PROFILE_SERVICE, ProfileService } from "./services/profile.ts";
import { REPORTING_SERVICE, ReportingService } from "./services/reporting.ts";
import { SERVICE_RECORD_SERVICE, ServiceRecordService } from "./services/service-records.ts";
import type { Logger } from "@std/log";

export interface ApplicationContainer extends ApiDependencies {
  container: DependencyContainer;
}

export function createApplicationContainer(db: Database, logger: Logger): ApplicationContainer {
  const scope = container.createChildContainer();
  scope.register(DATABASE, { useValue: db });
  scope.register(LOGGER, { useValue: logger });
  scope.register(UNIT_OF_WORK, { useClass: DrizzleUnitOfWork });
  scope.register(PEOPLE_REPOSITORY, { useClass: DrizzlePeopleRepository });
  scope.register(AIRCRAFT_REPOSITORY, { useClass: DrizzleAircraftRepository });
  scope.register(ISSUE_REPOSITORY, { useClass: DrizzleIssueRepository });
  scope.register(SERVICE_RECORD_REPOSITORY, { useClass: DrizzleServiceRecordRepository });
  scope.register(CALENDAR_REPOSITORY, { useClass: DrizzleCalendarRepository });
  scope.register(PROFILE_SERVICE, { useClass: ProfileService });
  scope.register(REPORTING_SERVICE, { useClass: ReportingService });
  scope.register(AIRCRAFT_SERVICE, { useClass: AircraftService });
  scope.register(ISSUE_SERVICE, { useClass: IssueService });
  scope.register(SERVICE_RECORD_SERVICE, { useClass: ServiceRecordService });
  scope.register(PEOPLE_SERVICE, { useClass: PeopleService });
  return {
    container: scope,
    unitOfWork: scope.resolve(UNIT_OF_WORK),
    peopleRepository: scope.resolve(PEOPLE_REPOSITORY),
    profile: scope.resolve(PROFILE_SERVICE),
    reporting: scope.resolve(REPORTING_SERVICE),
    aircraft: scope.resolve(AIRCRAFT_SERVICE),
    issues: scope.resolve(ISSUE_SERVICE),
    serviceRecords: scope.resolve(SERVICE_RECORD_SERVICE),
    people: scope.resolve(PEOPLE_SERVICE),
  };
}
