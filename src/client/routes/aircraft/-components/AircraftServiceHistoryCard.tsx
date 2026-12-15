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
  const finalizedRecords = serviceRecords.filter((record) => record.status === "final");

  return (
    <SectionCard
      title="Service history"
      description="Finalized service records for this aircraft."
    >
      {finalizedRecords.length === 0
        ? (
          <EmptyState
            title="No finalized service records"
            description="Resolved issues with a finalized repair will appear here."
          />
        )
        : (
          <div className="space-y-3">
            {finalizedRecords.map((record) => (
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
    <div className="mb-1 text-xs text-slate-500">
      Issue:{" "}
      <Link
        to={`/issues/${record.issueId}`}
        className="font-medium text-blue-700 hover:text-blue-800"
      >
        {issue?.title ?? record.issueId}
      </Link>
    </div>
  );
}
