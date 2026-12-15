import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCalendarQuery } from "./-hooks/use-calendar-query.ts";
import { addMonths, buildMonthGrid, formatMonthLabel, startOfMonth } from "../../libs/format.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { CalendarGrid } from "./CalendarGrid.tsx";
import { CalendarAgenda } from "./CalendarAgenda.tsx";
import { windowsForMonth } from "./calendar-utils.ts";

export function CalendarPage() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const days = buildMonthGrid(month);
  const rangeStart = days[0] ?? startOfMonth(month);
  const rangeEnd = new Date(
    rangeStart.getFullYear(),
    rangeStart.getMonth(),
    rangeStart.getDate() + days.length,
  );
  const from = rangeStart.toISOString();
  const to = rangeEnd.toISOString();

  const query = useCalendarQuery(from, to);
  const monthWindowCount = query.data ? windowsForMonth(query.data, month).length : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Planning"
        title="Maintenance calendar"
        description="Repair windows for the visible month. Overlapping schedules are allowed and no drag-and-drop is provided."
      />

      <Card className="mb-4 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Previous month"
            onClick={() => setMonth((current) => addMonths(current, -1))}
            icon={<ChevronLeft className="size-4" aria-hidden="true" />}
          />
          <h2 className="min-w-40 text-center text-sm font-semibold text-slate-900">
            {formatMonthLabel(month)}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Next month"
            onClick={() => setMonth((current) => addMonths(current, 1))}
            icon={<ChevronRight className="size-4" aria-hidden="true" />}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMonth(startOfMonth(new Date()))}>
            Today
          </Button>
          <span className="text-xs text-slate-500">
            {query.data
              ? `${monthWindowCount} scheduled window${monthWindowCount === 1 ? "" : "s"}`
              : "Loading windows"}
          </span>
        </div>
      </Card>

      {query.isPending ? <LoadingState label="Loading repair windows…" /> : null}
      {query.isError
        ? (
          <ErrorState
            error={query.error}
            onRetry={() => void query.refetch()}
            title="Unable to load the calendar"
          />
        )
        : null}
      {query.data
        ? (
          <>
            <div className="hidden md:block">
              <CalendarGrid month={month} days={days} windows={query.data} />
            </div>
            <div className="md:hidden">
              <CalendarAgenda month={month} windows={query.data} />
            </div>
            {query.data.length === 0
              ? (
                <div className="mt-4">
                  <EmptyState
                    title="No repair windows in this range"
                    description="Scheduled issues appear here once a service manager sets a repair window."
                  />
                </div>
              )
              : null}
          </>
        )
        : null}
    </div>
  );
}
