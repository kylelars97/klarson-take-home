import { useState } from "react";
import { Plus } from "lucide-react";
import type { DashboardDto } from "../../../models/reporting.ts";
import { useDashboardQuery } from "./-hooks/use-dashboard-query.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { LinkButton } from "../../components/ui/LinkButton.tsx";
import { DashboardSummary } from "./-components/DashboardSummary.tsx";
import { AircraftStatusCard } from "./-components/AircraftStatusCard.tsx";
import { TriageQueueCard } from "./-components/TriageQueueCard.tsx";

export function DashboardPage() {
  const [aircraftPage, setAircraftPage] = useState(1);
  const [triagePage, setTriagePage] = useState(1);
  const query = useDashboardQuery({
    aircraft: { page: aircraftPage, pageSize: 5 },
    triage: { page: triagePage, pageSize: 5 },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Flight operations"
        title="Operations dashboard"
        description="Fleet clearance, active maintenance, and the unresolved triage queue."
        actions={
          <LinkButton to="/issues/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Report issue
          </LinkButton>
        }
      />
      {query.isPending ? <LoadingState label="Loading operations overview…" /> : null}
      {query.isError
        ? (
          <ErrorState
            error={query.error}
            onRetry={() => void query.refetch()}
            title="Unable to load the dashboard"
          />
        )
        : null}
      {query.data
        ? (
          <DashboardContent
            data={query.data}
            onAircraftPageChange={setAircraftPage}
            onTriagePageChange={setTriagePage}
          />
        )
        : null}
    </div>
  );
}

interface DashboardContentProps {
  data: DashboardDto;
  onAircraftPageChange: (page: number) => void;
  onTriagePageChange: (page: number) => void;
}

function DashboardContent({
  data,
  onAircraftPageChange,
  onTriagePageChange,
}: DashboardContentProps) {
  return (
    <div className="space-y-6">
      <DashboardSummary counts={data.counts} />
      <AircraftStatusCard
        aircraft={data.aircraft.items}
        pagination={data.aircraft.pagination}
        onPageChange={onAircraftPageChange}
      />
      <TriageQueueCard
        issues={data.triage.items}
        pagination={data.triage.pagination}
        onPageChange={onTriagePageChange}
      />
    </div>
  );
}
