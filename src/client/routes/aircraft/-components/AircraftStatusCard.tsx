import type { AircraftDto } from "../../../../models/aircraft.ts";
import { formatDateTime } from "../../../libs/format.ts";
import { aircraftTypeLabels, flightStatusLabels, lifecycleLabels } from "../../../libs/labels.ts";
import { SectionCard } from "../../../components/ui/Card.tsx";
import { Alert } from "../../../components/ui/States.tsx";
import { FlightStatusBadge, LifecycleBadge } from "../../../components/ui/Badge.tsx";

export function AircraftStatusCard({ aircraft }: { aircraft: AircraftDto }) {
  return (
    <SectionCard title="Status and details">
      <div className="flex flex-wrap items-center gap-2">
        <FlightStatusBadge status={aircraft.flightStatus} />
        <LifecycleBadge lifecycle={aircraft.lifecycle} />
        <span className="text-xs text-slate-500">
          {flightStatusLabels[aircraft.flightStatus]} · {lifecycleLabels[aircraft.lifecycle]}
        </span>
      </div>
      {aircraft.flightStatus === "grounded"
        ? (
          <Alert tone="error" className="mt-3" title="Aircraft grounded">
            At least one unresolved high-severity issue is keeping this aircraft out of service.
          </Alert>
        )
        : null}
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <Detail label="Tail number" value={aircraft.tailNumber} />
        <Detail label="Type" value={aircraftTypeLabels[aircraft.type]} />
        <Detail label="Make" value={aircraft.make} />
        <Detail label="Model" value={aircraft.model} />
        <Detail label="Year" value={String(aircraft.year)} />
        <Detail label="Open issues" value={String(aircraft.openIssueCount)} />
        <Detail label="Added" value={formatDateTime(aircraft.createdAt)} />
        <Detail label="Updated" value={formatDateTime(aircraft.updatedAt)} />
      </dl>
    </SectionCard>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="text-slate-700">{value}</dd>
    </div>
  );
}
