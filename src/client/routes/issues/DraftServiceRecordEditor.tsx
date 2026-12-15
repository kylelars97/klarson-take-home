import { type FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, ShieldCheck } from "lucide-react";
import type { ServiceRecordDto } from "../../../models/service-records.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { invalidateIssueData } from "../../libs/invalidate.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Textarea } from "../../components/ui/Form.tsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.tsx";
import { ReplacedPartsEditor } from "./-components/ReplacedPartsEditor.tsx";

export function DraftServiceRecordEditor(
  { issueId, record }: { issueId: string; record: ServiceRecordDto },
) {
  const queryClient = useQueryClient();
  const [summary, setSummary] = useState(record.workSummary);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const summaryMutation = useMutation({
    mutationFn: () => api.updateServiceRecord(issueId, { workSummary: summary.trim() }),
    onSuccess: () => invalidateIssueData(queryClient, issueId),
  });

  const resolveMutation = useMutation({
    mutationFn: () => api.resolveIssue(issueId, { workSummary: summary.trim() }),
    onSuccess: async () => {
      setResolveOpen(false);
      await invalidateIssueData(queryClient, issueId);
    },
  });

  function submitSummary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    summaryMutation.mutate();
  }

  function openResolve() {
    resolveMutation.reset();
    if (!summary.trim()) {
      setResolveError("Work summary is required before resolving.");
      return;
    }
    setResolveError(null);
    setResolveOpen(true);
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
              onChange={(event) => {
                setSummary(event.target.value);
                setResolveError(null);
              }}
              maxLength={500}
              placeholder="Describe the repair work completed so far."
            />
          </Field>
          {resolveError
            ? (
              <Alert tone="error">
                {resolveError}
              </Alert>
            )
            : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {summaryMutation.isSuccess
                ? "Summary saved."
                : `Started by ${record.startedBy.name}.`}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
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
              <Button
                type="button"
                size="sm"
                onClick={openResolve}
                icon={<ShieldCheck className="size-4" aria-hidden="true" />}
              >
                Resolve issue
              </Button>
            </div>
          </div>
        </form>

        <ReplacedPartsEditor issueId={issueId} parts={record.parts} />

        {resolveOpen
          ? (
            <ConfirmDialog
              open
              title="Resolve this issue?"
              description="The draft service record is finalized and the issue closes."
              confirmLabel="Resolve issue"
              tone="primary"
              pending={resolveMutation.isPending}
              error={resolveMutation.isError ? errorMessage(resolveMutation.error) : null}
              onCancel={() => setResolveOpen(false)}
              onConfirm={() => resolveMutation.mutate()}
            >
              <p className="text-sm text-slate-600">
                Work summary: <span className="font-medium">{summary}</span>
              </p>
            </ConfirmDialog>
          )
          : null}
      </div>
    </SectionCard>
  );
}
