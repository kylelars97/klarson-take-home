import { inject, injectable } from "tsyringe";
import type { ActorContext } from "../../models/actor.ts";
import type {
  CalendarRange,
  CalendarWindowDto,
  DashboardDto,
  DashboardQuery,
} from "../../models/reporting.ts";
import { UNIT_OF_WORK, type UnitOfWork } from "../libs/database.ts";
import { ValidationError } from "../libs/errors.ts";
import { AIRCRAFT_REPOSITORY, type AircraftRepository } from "../repositories/aircraft.ts";
import { CALENDAR_REPOSITORY, type CalendarRepository } from "../repositories/calendar.ts";
import { ISSUE_REPOSITORY, type IssueRepository } from "../repositories/issues.ts";
import { isUnresolved, UNRESOLVED_STATUSES } from "./libs/airworthiness.ts";
import { toPageRequest } from "./libs/pagination.ts";

export const REPORTING_SERVICE = Symbol("ReportingService");

export interface ReportingServiceContract {
  dashboard(actor: ActorContext, query: DashboardQuery): Promise<DashboardDto>;
  calendar(actor: ActorContext, range: CalendarRange): Promise<CalendarWindowDto[]>;
}

@injectable()
export class ReportingService implements ReportingServiceContract {
  constructor(
    @inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @inject(AIRCRAFT_REPOSITORY) private readonly aircraft: AircraftRepository,
    @inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
    @inject(CALENDAR_REPOSITORY) private readonly calendarRepository: CalendarRepository,
  ) {}

  dashboard(actor: ActorContext, query: DashboardQuery): Promise<DashboardDto> {
    return this.unitOfWork.run(actor, async (context) => {
      const [fleet, issues, aircraft, triage] = await Promise.all([
        this.aircraft.listAll(context, { lifecycle: "active" }),
        this.issues.listAll(context, {}),
        this.aircraft.list(
          context,
          { lifecycle: "active" },
          toPageRequest(query.aircraft),
        ),
        this.issues.list(
          context,
          { statuses: UNRESOLVED_STATUSES, sort: "triage" },
          toPageRequest(query.triage),
        ),
      ]);
      return { fleet, issues, aircraft, triage };
    }).then(({ fleet, issues, aircraft, triage }) => {
      const unresolved = issues.filter((issue) => isUnresolved(issue.status));
      return {
        counts: {
          totalActiveAircraft: fleet.length,
          cleared: fleet.filter((item) => item.flightStatus === "cleared_to_fly").length,
          grounded: fleet.filter((item) => item.flightStatus === "grounded").length,
          maintenance: fleet.filter((item) => item.flightStatus === "maintenance").length,
          unresolvedIssues: unresolved.length,
        },
        aircraft,
        triage,
      };
    });
  }

  calendar(actor: ActorContext, range: CalendarRange): Promise<CalendarWindowDto[]> {
    const from = Date.parse(range.from);
    const to = Date.parse(range.to);
    if (Number.isNaN(from) || Number.isNaN(to) || to <= from) {
      throw new ValidationError("Calendar range must have a valid start before its end.");
    }
    return this.unitOfWork.run(actor, (context) =>
      this.calendarRepository.windows(context, {
        from: new Date(from).toISOString(),
        to: new Date(to).toISOString(),
      })).then((rows) =>
        rows.map((row) => ({
          ...row,
          scheduleStart: row.scheduleStart.toISOString(),
          scheduleEnd: row.scheduleEnd.toISOString(),
        }))
      );
  }
}
