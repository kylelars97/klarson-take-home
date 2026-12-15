import { ChevronDown } from "lucide-react";
import type { EventDto } from "../../models/events.ts";
import { eventTypeLabel } from "../libs/labels.ts";
import { formatDateTime, formatJson } from "../libs/format.ts";
import { cn } from "../libs/cn.ts";

export function CollapsibleEventTimeline(
  { events, emptyLabel, label = "Show audit events" }: {
    events: EventDto[];
    emptyLabel: string;
    label?: string;
  },
) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md text-sm font-medium text-slate-700 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
        <span>{label} ({events.length})</span>
        <ChevronDown
          className="size-4 text-slate-400 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="mt-3">
        <EventTimeline events={events} emptyLabel={emptyLabel} />
      </div>
    </details>
  );
}

export function EventTimeline({ events, emptyLabel }: { events: EventDto[]; emptyLabel: string }) {
  if (events.length === 0) {
    return <p className="py-4 text-sm text-slate-500">{emptyLabel}</p>;
  }

  const ordered = [...events].sort((left, right) =>
    new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
  );

  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-5">
      {ordered.map((event) => (
        <li key={event.id} className="relative">
          <span className="absolute -left-[26px] top-1 size-2.5 rounded-full border-2 border-white bg-blue-500 ring-1 ring-blue-200" />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-medium text-slate-800">{eventTypeLabel(event.eventType)}</p>
            <span className="text-xs text-slate-400">{formatDateTime(event.createdAt)}</span>
          </div>
          <p className="text-xs text-slate-500">by {event.actor.name}</p>
          <EventPayload payload={event.payload} />
        </li>
      ))}
    </ol>
  );
}

function EventPayload({ payload }: { payload: EventDto["payload"] }) {
  if (payload === null) return null;
  return (
    <details className="group mt-1.5">
      <summary className="cursor-pointer text-xs font-medium text-blue-700 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        View details
      </summary>
      <pre
        className={cn(
          "mt-1.5 max-h-48 overflow-auto rounded-md bg-slate-900 px-3 py-2 text-[11px] leading-relaxed text-slate-100",
        )}
      >
        {formatJson(payload)}
      </pre>
    </details>
  );
}
