import { and, eq, gt, isNotNull, lt } from "drizzle-orm";
import { injectable } from "tsyringe";
import type { CalendarRange } from "../../../models/reporting.ts";
import { aircraft } from "../../../db/schema/aircraft.sql.ts";
import { issues } from "../../../db/schema/issues.sql.ts";
import type { PersistenceContext } from "../../libs/database.ts";
import type { CalendarRepository, CalendarWindowRecord } from "../calendar.ts";

@injectable()
export class DrizzleCalendarRepository implements CalendarRepository {
  async windows(
    context: PersistenceContext,
    range: CalendarRange,
  ): Promise<CalendarWindowRecord[]> {
    const rows = await context.tx
      .select({
        issueId: issues.id,
        title: issues.title,
        aircraftId: issues.aircraftId,
        aircraftTailNumber: aircraft.tailNumber,
        severity: issues.severity,
        status: issues.status,
        scheduleStart: issues.scheduleStart,
        scheduleEnd: issues.scheduleEnd,
      })
      .from(issues)
      .innerJoin(aircraft, eq(aircraft.id, issues.aircraftId))
      .where(and(
        isNotNull(issues.scheduleStart),
        isNotNull(issues.scheduleEnd),
        lt(issues.scheduleStart, new Date(range.to)),
        gt(issues.scheduleEnd, new Date(range.from)),
      ))
      .orderBy(issues.scheduleStart, aircraft.tailNumber);
    return rows.flatMap((row) =>
      row.scheduleStart && row.scheduleEnd
        ? [{ ...row, scheduleStart: row.scheduleStart, scheduleEnd: row.scheduleEnd }]
        : []
    );
  }
}
