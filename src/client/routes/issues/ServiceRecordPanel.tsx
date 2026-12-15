import type { IssueDto } from "../../../models/issues.ts";
import type { ServiceRecordDto } from "../../../models/service-records.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { canEditDraft } from "../../libs/permissions.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert, EmptyState } from "../../components/ui/States.tsx";
import { DraftServiceRecordEditor } from "./DraftServiceRecordEditor.tsx";
import { ServiceRecordCard } from "./ServiceRecordCard.tsx";

export function ServiceRecordPanel(
  { issue, records, personId }: { issue: IssueDto; records: ServiceRecordDto[]; personId: string },
) {
  const { actingRole } = useProfile();
  const draft = records.find((record) => record.status === "draft");
  const finals = records
    .filter((record) => record.status === "final")
    .sort((left, right) => left.cycleNumber - right.cycleNumber);
  const editable = canEditDraft(actingRole, personId, issue);

  return (
    <SectionCard
      title="Service records"
      description="Finalized repairs are immutable; reopening starts a new cycle."
    >
      <div className="space-y-3">
        {issue.status === "in_progress" && !draft
          ? (
            <Alert tone="warning" title="Draft record missing">
              This in-progress repair has no draft service record.
            </Alert>
          )
          : null}

        {draft && editable ? <DraftServiceRecordEditor issueId={issue.id} record={draft} /> : null}

        {draft && !editable
          ? (
            <div className="space-y-2">
              <ServiceRecordCard record={draft} />
              <p className="text-xs text-slate-500">
                Only assigned mechanics and service managers may edit this draft.
              </p>
            </div>
          )
          : null}

        {finals.length === 0 && !draft
          ? (
            <EmptyState
              title="No service records yet"
              description="Starting a scheduled repair creates the draft service record."
            />
          )
          : null}

        {finals.length > 0
          ? (
            <div className="space-y-3 border-t border-slate-200 pt-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Final service history
              </h3>
              {finals.map((record) => <ServiceRecordCard key={record.id} record={record} />)}
            </div>
          )
          : null}
      </div>
    </SectionCard>
  );
}
