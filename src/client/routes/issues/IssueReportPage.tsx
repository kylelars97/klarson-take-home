import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send } from "lucide-react";
import type { CreateIssueInput, Severity } from "../../../models/issues.ts";
import { SEVERITIES } from "../../../models/issues.ts";
import { useAircraftQuery } from "../../hooks/use-aircraft-query.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "../../libs/format.ts";
import { severityLabels } from "../../libs/labels.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { LinkButton } from "../../components/ui/LinkButton.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { Alert, ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { Field, Input, Select, Textarea } from "../../components/ui/Form.tsx";

export function IssueReportPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [aircraftId, setAircraftId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [component, setComponent] = useState("");
  const [severity, setSeverity] = useState<Severity>("medium");
  const [observedAt, setObservedAt] = useState(() =>
    toDateTimeLocalValue(new Date().toISOString())
  );
  const [formError, setFormError] = useState<string | null>(null);

  const aircraftQuery = useAircraftQuery({ lifecycle: "active" }, { page: 1, pageSize: 100 });

  const mutation = useMutation({
    mutationFn: (input: CreateIssueInput) => api.createIssue(input),
    onSuccess: async (issue) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["issues"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["aircraft"] }),
      ]);
      navigate(`/issues/${issue.id}`);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const isoObservedAt = fromDateTimeLocalValue(observedAt);
    if (!aircraftId) {
      setFormError("Select the aircraft this issue was observed on.");
      return;
    }
    if (!title.trim() || !description.trim()) {
      setFormError("Title and description are required.");
      return;
    }
    if (!isoObservedAt) {
      setFormError("Observed date and time is invalid.");
      return;
    }
    mutation.mutate({
      aircraftId,
      title: title.trim(),
      description: description.trim(),
      component: component.trim() || null,
      severity,
      observedAt: isoObservedAt,
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Maintenance"
        backLink={
          <Link
            to="/issues"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to issues
          </Link>
        }
        title="Report an issue"
        description="Capture a defect with the aircraft, severity, and observation time. Scheduling and assignment follow triage."
      />

      <div className="max-w-2xl">
        {aircraftQuery.isPending ? <LoadingState label="Loading active aircraft…" /> : null}
        {aircraftQuery.isError
          ? (
            <ErrorState
              error={aircraftQuery.error}
              onRetry={() => void aircraftQuery.refetch()}
              title="Unable to load aircraft"
            />
          )
          : null}
        {aircraftQuery.data
          ? (
            <Card>
              <form onSubmit={handleSubmit} className="space-y-4 px-4 py-4 sm:px-5">
                {(aircraftQuery.data?.items.length ?? 0) === 0
                  ? (
                    <Alert tone="warning" title="No active aircraft">
                      A service manager must add an active aircraft before issues can be reported.
                    </Alert>
                  )
                  : null}
                {mutation.isError
                  ? (
                    <Alert tone="error" title="Issue not reported">
                      {errorMessage(mutation.error)}
                    </Alert>
                  )
                  : null}
                {formError ? <Alert tone="error">{formError}</Alert> : null}

                <Field label="Aircraft" htmlFor="issue-aircraft" required>
                  <Select
                    id="issue-aircraft"
                    value={aircraftId}
                    onChange={(event) => setAircraftId(event.target.value)}
                    required
                  >
                    <option value="">Select an active aircraft</option>
                    {(aircraftQuery.data?.items ?? []).map((aircraft) => (
                      <option key={aircraft.id} value={aircraft.id}>
                        {aircraft.tailNumber} · {aircraft.make} {aircraft.model}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Title"
                  htmlFor="issue-title"
                  required
                  hint="Short summary shown in triage and tables."
                >
                  <Input
                    id="issue-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={500}
                    placeholder="Cracked cockpit window"
                    required
                  />
                </Field>

                <Field label="Description" htmlFor="issue-description" required>
                  <Textarea
                    id="issue-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="What was observed and under what conditions?"
                    required
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Component"
                    htmlFor="issue-component"
                    hint="Optional free text, e.g. windshield."
                  >
                    <Input
                      id="issue-component"
                      value={component}
                      onChange={(event) => setComponent(event.target.value)}
                      maxLength={500}
                      placeholder="windshield"
                    />
                  </Field>
                  <Field
                    label="Severity"
                    htmlFor="issue-severity"
                    required
                    hint="High severity grounds the aircraft."
                  >
                    <Select
                      id="issue-severity"
                      value={severity}
                      onChange={(event) => setSeverity(event.target.value as Severity)}
                    >
                      {SEVERITIES.map((value) => (
                        <option key={value} value={value}>{severityLabels[value]}</option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field
                  label="Observed at"
                  htmlFor="issue-observed"
                  required
                  hint="Stored in UTC and displayed in your local time."
                >
                  <Input
                    id="issue-observed"
                    type="datetime-local"
                    value={observedAt}
                    onChange={(event) => setObservedAt(event.target.value)}
                    required
                  />
                </Field>

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
                  <LinkButton to="/issues" variant="secondary">Cancel</LinkButton>
                  <Button
                    type="submit"
                    loading={mutation.isPending}
                    disabled={(aircraftQuery.data?.items.length ?? 0) === 0}
                    icon={<Send className="size-4" aria-hidden="true" />}
                  >
                    Report issue
                  </Button>
                </div>
              </form>
            </Card>
          )
          : null}
      </div>
    </div>
  );
}
