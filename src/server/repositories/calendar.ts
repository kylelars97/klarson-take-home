import type { IssueStatus, Severity } from "../../models/issues.ts";
import type { CalendarRange } from "../../models/reporting.ts";
import type { PersistenceContext } from "../libs/database.ts";

export const CALENDAR_REPOSITORY = Symbol("CalendarRepository");

export interface CalendarWindowRecord {
  issueId: string;
  title: string;
  aircraftId: string;
  aircraftTailNumber: string;
  severity: Severity;
  status: IssueStatus;
  scheduleStart: Date;
  scheduleEnd: Date;
}

export interface CalendarRepository {
  windows(context: PersistenceContext, range: CalendarRange): Promise<CalendarWindowRecord[]>;
}
