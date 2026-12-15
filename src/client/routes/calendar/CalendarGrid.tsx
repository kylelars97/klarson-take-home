import { Link } from "react-router-dom";
import type { CalendarWindowDto } from "../../../models/reporting.ts";
import { formatDayNumber, formatTime, formatWeekday, isSameMonth } from "../../libs/format.ts";
import { cn } from "../../libs/cn.ts";
import { issueStatusLabels } from "../../libs/labels.ts";
import { windowsForDay } from "./calendar-utils.ts";

const severityDot: Record<string, string> = {
  high: "bg-red-500",
  medium: "bg-amber-500",
  low: "bg-slate-400",
};

export function CalendarGrid(
  { month, days, windows }: { month: Date; days: Date[]; windows: CalendarWindowDto[] },
) {
  const weekdays = days.slice(0, 7).map((day) => formatWeekday(day));
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
        {weekdays.map((label) => (
          <div
            key={label}
            className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dayWindows = windowsForDay(windows, day);
          const inMonth = isSameMonth(day, month);
          return (
            <div
              key={day.toISOString()}
              className={cn(
                "min-h-28 border-b border-r border-slate-100 p-1.5 [&:nth-child(7n)]:border-r-0",
                inMonth ? "bg-white" : "bg-slate-50/60",
              )}
            >
              <div
                className={cn(
                  "mb-1 flex justify-end text-[11px] font-semibold",
                  inMonth ? "text-slate-600" : "text-slate-400",
                )}
              >
                {formatDayNumber(day)}
              </div>
              <div className="space-y-1">
                {dayWindows.map((window) => (
                  <Link
                    key={`${window.issueId}-${window.scheduleStart}`}
                    to={`/issues/${window.issueId}`}
                    title={`${window.aircraftTailNumber} · ${window.title}`}
                    className="block rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[10px] leading-tight text-slate-700 hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                  >
                    <span className="flex items-center gap-1">
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          severityDot[window.severity],
                        )}
                      />
                      <span className="truncate font-semibold">{window.aircraftTailNumber}</span>
                    </span>
                    <span className="mt-0.5 block truncate">{window.title}</span>
                    <span className="block text-slate-400">
                      {formatTime(window.scheduleStart)} · {issueStatusLabels[window.status]}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
