import { Link } from "react-router-dom";
import type { CalendarWindowDto } from "../../../models/reporting.ts";
import { formatDayLabel, formatTime, toDateKey } from "../../libs/format.ts";
import { IssueStatusBadge, SeverityBadge } from "../../components/ui/Badge.tsx";
import { windowsForMonth } from "./calendar-utils.ts";

export function CalendarAgenda(
  { month, windows }: { month: Date; windows: CalendarWindowDto[] },
) {
  const monthWindows = windowsForMonth(windows, month);
  const groups = new Map<string, { date: Date; items: CalendarWindowDto[] }>();
  for (const window of monthWindows) {
    const date = new Date(window.scheduleStart);
    const key = toDateKey(date);
    const existing = groups.get(key);
    if (existing) existing.items.push(window);
    else groups.set(key, { date, items: [window] });
  }

  if (groups.size === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        No repair windows in this month.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {[...groups.values()].map((group) => (
        <section key={toDateKey(group.date)}>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {formatDayLabel(group.date)}
          </h3>
          <ul className="space-y-2">
            {group.items.map((window) => (
              <li key={`${window.issueId}-${window.scheduleStart}`}>
                <Link
                  to={`/issues/${window.issueId}`}
                  className="block rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm hover:border-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {window.aircraftTailNumber}
                      </p>
                      <p className="truncate text-sm text-slate-700">{window.title}</p>
                    </div>
                    <SeverityBadge severity={window.severity} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <IssueStatusBadge status={window.status} />
                    <span>
                      {formatTime(window.scheduleStart)} – {formatTime(window.scheduleEnd)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
