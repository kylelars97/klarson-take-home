import { type FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Trash2 } from "lucide-react";
import type { IssueDto } from "../../../models/issues.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { invalidateIssueData } from "../../libs/invalidate.ts";
import { canManageIssues } from "../../libs/permissions.ts";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "../../libs/format.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Input } from "../../components/ui/Form.tsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.tsx";

function defaultWindow(): { start: string; end: string } {
  const start = new Date(Date.now() + 60 * 60 * 1000);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  return {
    start: toDateTimeLocalValue(start.toISOString()),
    end: toDateTimeLocalValue(end.toISOString()),
  };
}

export function IssueSchedulePanel({ issue }: { issue: IssueDto }) {
  const { actingRole } = useProfile();
  const queryClient = useQueryClient();
  const fallback = defaultWindow();
  const [start, setStart] = useState(() =>
    toDateTimeLocalValue(issue.scheduleStart) || fallback.start
  );
  const [end, setEnd] = useState(() => toDateTimeLocalValue(issue.scheduleEnd) || fallback.end);
  const [formError, setFormError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const saveMutation = useMutation({
    mutationFn: (input: { start: string; end: string }) => api.setSchedule(issue.id, input),
    onSuccess: () => invalidateIssueData(queryClient, issue.id),
  });

  const removeMutation = useMutation({
    mutationFn: () => api.removeSchedule(issue.id),
    onSuccess: async () => {
      setRemoving(false);
      await invalidateIssueData(queryClient, issue.id);
    },
  });

  if (!canManageIssues(actingRole)) return null;
  if (issue.status !== "reported" && issue.status !== "scheduled") return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const startIso = fromDateTimeLocalValue(start);
    const endIso = fromDateTimeLocalValue(end);
    if (!startIso || !endIso) {
      setFormError("Enter a valid start and end time.");
      return;
    }
    if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      setFormError("The repair window end must be after its start.");
      return;
    }
    saveMutation.mutate({ start: startIso, end: endIso });
  }

  return (
    <SectionCard
      title="Repair schedule"
      description="Windows are stored in UTC and shown in local time."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {saveMutation.isError
          ? (
            <Alert tone="error" title="Schedule not saved">
              {errorMessage(saveMutation.error)}
            </Alert>
          )
          : null}
        {formError ? <Alert tone="error">{formError}</Alert> : null}
        <Field label="Start" htmlFor={`schedule-start-${issue.id}`} required>
          <Input
            id={`schedule-start-${issue.id}`}
            type="datetime-local"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            required
          />
        </Field>
        <Field label="End" htmlFor={`schedule-end-${issue.id}`} required>
          <Input
            id={`schedule-end-${issue.id}`}
            type="datetime-local"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            required
          />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="submit"
            size="sm"
            loading={saveMutation.isPending}
            icon={<CalendarClock className="size-4" aria-hidden="true" />}
          >
            {issue.scheduleStart ? "Update schedule" : "Schedule repair"}
          </Button>
          {issue.status === "scheduled"
            ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRemoving(true)}
                icon={<Trash2 className="size-4" aria-hidden="true" />}
              >
                Remove
              </Button>
            )
            : null}
        </div>
      </form>

      {removing
        ? (
          <ConfirmDialog
            open
            title="Return this issue to triage?"
            description="Removing the repair window returns the issue to Reported. Assignments are retained."
            confirmLabel="Remove schedule"
            tone="warning"
            pending={removeMutation.isPending}
            error={removeMutation.isError ? errorMessage(removeMutation.error) : null}
            onCancel={() => setRemoving(false)}
            onConfirm={() => removeMutation.mutate()}
          />
        )
        : null}
    </SectionCard>
  );
}
