import type { EventDto } from "../../../../models/events.ts";
import { SectionCard } from "../../../components/ui/Card.tsx";
import { EventTimeline } from "../../../components/EventTimeline.tsx";

export function AircraftAuditCard({ events }: { events: EventDto[] }) {
  return (
    <SectionCard title="Aircraft audit" description="Administrative changes to this airframe.">
      <EventTimeline events={events} emptyLabel="No aircraft audit events recorded." />
    </SectionCard>
  );
}
