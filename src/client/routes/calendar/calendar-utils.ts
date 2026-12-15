import type { CalendarWindowDto } from "../../../models/reporting.ts";
import { dayBounds } from "../../libs/format.ts";

export function windowsForDay(windows: CalendarWindowDto[], date: Date): CalendarWindowDto[] {
  const { start, end } = dayBounds(date);
  return windows
    .filter((window) =>
      new Date(window.scheduleStart) < end && new Date(window.scheduleEnd) > start
    )
    .sort((left, right) =>
      new Date(left.scheduleStart).getTime() - new Date(right.scheduleStart).getTime()
    );
}

export function windowsForMonth(
  windows: CalendarWindowDto[],
  month: Date,
): CalendarWindowDto[] {
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  return windows
    .filter((window) =>
      new Date(window.scheduleStart) < end && new Date(window.scheduleEnd) > start
    )
    .sort((left, right) =>
      new Date(left.scheduleStart).getTime() - new Date(right.scheduleStart).getTime()
    );
}
