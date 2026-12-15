import type { EventDto } from "../../../../models/events.ts";
import { SectionCard } from "../../../components/ui/Card.tsx";
import { CollapsibleEventTimeline } from "../../../components/EventTimeline.tsx";

export function AircraftAuditCard({ events }: { events: EventDto[] }) {
  return (
    <SectionCard title="Aircraft audit" description="Administrative changes to this airframe.">
      <CollapsibleEventTimeline
        events={events}
        emptyLabel="No aircraft audit events recorded."
      />
    </SectionCard>
  );
}
