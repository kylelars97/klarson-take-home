import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Plane } from "lucide-react";
import { formatDateTime } from "../../libs/format.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { SectionCard } from "../../components/ui/Card.tsx";
import { CollapsibleEventTimeline } from "../../components/EventTimeline.tsx";
import { IssueSummaryCard } from "./IssueSummaryCard.tsx";
import { IssueEditPanel } from "./IssueEditPanel.tsx";
import { IssueSchedulePanel } from "./IssueSchedulePanel.tsx";
import { IssueAssignmentsPanel } from "./IssueAssignmentsPanel.tsx";
import { IssueActions } from "./IssueActions.tsx";
import { ServiceRecordPanel } from "./ServiceRecordPanel.tsx";
import { useIssueDetailQuery } from "./-hooks/use-issue-detail-query.ts";

export function IssueDetailPage() {
  const { issueId = "" } = useParams();
  const { profile } = useProfile();
  const query = useIssueDetailQuery(issueId);

  if (query.isPending) return <LoadingState label="Loading issue…" />;
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        onRetry={() => void query.refetch()}
        title="Unable to load this issue"
      />
    );
  }

  const { issue, serviceRecords, events } = query.data;
  const draft = serviceRecords.find((record) => record.status === "draft");
  const draftSummary = draft?.workSummary ?? "";

  return (
    <div>
      <PageHeader
        eyebrow={`Issue · ${issue.aircraftTailNumber}`}
        backLink={
          <Link
            to="/issues"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to issues
          </Link>
        }
        title={issue.title}
        description={`Observed ${
          formatDateTime(issue.observedAt)
        } · reported by ${issue.reporterName}`}
        actions={
          <Link
            to={`/aircraft/${issue.aircraftId}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Plane className="size-4" aria-hidden="true" /> {issue.aircraftTailNumber}
          </Link>
        }
      />

      <div key={issue.id} className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <IssueSummaryCard issue={issue} />
          <IssueEditPanel issue={issue} personId={profile.person.id} />
          <ServiceRecordPanel issue={issue} records={serviceRecords} personId={profile.person.id} />
          <SectionCard
            title="Audit timeline"
            description="Every issue and repair mutation, oldest first."
          >
            <CollapsibleEventTimeline
              events={events}
              emptyLabel="No audit events recorded for this issue."
              label="Show audit timeline"
            />
          </SectionCard>
        </div>
        <aside className="space-y-4">
          <IssueActions
            issue={issue}
            personId={profile.person.id}
            draftSummary={draftSummary}
            hasDraft={draft !== undefined}
          />
          <IssueSchedulePanel issue={issue} />
          <IssueAssignmentsPanel issue={issue} />
        </aside>
      </div>
    </div>
  );
}
