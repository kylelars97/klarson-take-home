import { Link } from "react-router-dom";
import type { IssueDto } from "../../../../models/issues.ts";
import type { ServiceRecordDto } from "../../../../models/service-records.ts";
import { SectionCard } from "../../../components/ui/Card.tsx";
import { EmptyState } from "../../../components/ui/States.tsx";
import { ServiceRecordCard } from "../../issues/ServiceRecordCard.tsx";

interface AircraftServiceHistoryCardProps {
  serviceRecords: ServiceRecordDto[];
  issues: IssueDto[];
}

export function AircraftServiceHistoryCard({
  serviceRecords,
  issues,
}: AircraftServiceHistoryCardProps) {
  return (
    <SectionCard
      title="Service history"
      description="Finalized and draft service records for this aircraft."
    >
      {serviceRecords.length === 0
        ? (
          <EmptyState
            title="No service records"
            description="Starting an issue repair creates a service record."
          />
        )
        : (
          <div className="space-y-3">
            {serviceRecords.map((record) => (
              <div key={record.id}>
                <IssueLink record={record} issues={issues} />
                <ServiceRecordCard record={record} />
              </div>
            ))}
          </div>
        )}
    </SectionCard>
  );
}

function IssueLink({ record, issues }: { record: ServiceRecordDto; issues: IssueDto[] }) {
  const issue = issues.find((item) => item.id === record.issueId);
  return (
    <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500">
      <span>
        Issue:{" "}
        <Link
          to={`/issues/${record.issueId}`}
          className="font-medium text-blue-700 hover:text-blue-800"
        >
          {issue?.title ?? record.issueId}
        </Link>
      </span>
      <span>Cycle {record.cycleNumber}</span>
    </div>
  );
}
