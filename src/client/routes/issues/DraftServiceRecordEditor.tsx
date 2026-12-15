import { type FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import type { ServiceRecordDto } from "../../../models/service-records.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { invalidateIssueData } from "../../libs/invalidate.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Textarea } from "../../components/ui/Form.tsx";
import { ReplacedPartsEditor } from "./-components/ReplacedPartsEditor.tsx";

export function DraftServiceRecordEditor(
  { issueId, record }: { issueId: string; record: ServiceRecordDto },
) {
  const queryClient = useQueryClient();
  const [summary, setSummary] = useState(record.workSummary);

  const summaryMutation = useMutation({
    mutationFn: () => api.updateServiceRecord(issueId, { workSummary: summary.trim() }),
    onSuccess: () => invalidateIssueData(queryClient, issueId),
  });

  function submitSummary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    summaryMutation.mutate();
  }

  return (
    <SectionCard
      title={`Draft service record · Cycle ${record.cycleNumber}`}
      description="Editable by assigned mechanics and service managers while the repair is in progress."
    >
      <div className="space-y-4">
        <form onSubmit={submitSummary} className="space-y-2">
          {summaryMutation.isError
            ? (
              <Alert tone="error" title="Summary not saved">
                {errorMessage(summaryMutation.error)}
              </Alert>
            )
            : null}
          <Field label="Work summary" htmlFor={`draft-summary-${record.id}`} required>
            <Textarea
              id={`draft-summary-${record.id}`}
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              maxLength={500}
              placeholder="Describe the repair work completed so far."
            />
          </Field>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {summaryMutation.isSuccess
                ? "Summary saved."
                : `Started by ${record.startedBy.name}.`}
            </p>
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              loading={summaryMutation.isPending}
              disabled={summary.trim().length === 0}
              icon={<Save className="size-4" aria-hidden="true" />}
            >
              Save summary
            </Button>
          </div>
        </form>

        <ReplacedPartsEditor issueId={issueId} parts={record.parts} />
      </div>
    </SectionCard>
  );
}
