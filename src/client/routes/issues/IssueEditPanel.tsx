import { type FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import type { IssueDto, Severity, UpdateIssueInput } from "../../../models/issues.ts";
import { SEVERITIES } from "../../../models/issues.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { invalidateIssueData } from "../../libs/invalidate.ts";
import { issueEditAccess } from "../../libs/permissions.ts";
import { severityLabels } from "../../libs/labels.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Input, Select, Textarea } from "../../components/ui/Form.tsx";

export function IssueEditPanel({ issue, personId }: { issue: IssueDto; personId: string }) {
  const { actingRole } = useProfile();
  const access = issueEditAccess(actingRole, personId, issue);
  if (access === "none") return null;
  return (
    <SectionCard
      title={access === "full" ? "Edit issue details" : "Update component"}
      description={access === "full"
        ? "Service managers can refine all report details while the issue is open."
        : "As an assigned mechanic you may refine the component field."}
    >
      <IssueEditForm issue={issue} access={access} />
    </SectionCard>
  );
}

function IssueEditForm({ issue, access }: { issue: IssueDto; access: "full" | "component" }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(issue.title);
  const [description, setDescription] = useState(issue.description);
  const [component, setComponent] = useState(issue.component ?? "");
  const [severity, setSeverity] = useState<Severity>(issue.severity);

  const mutation = useMutation({
    mutationFn: (input: UpdateIssueInput) => api.updateIssue(issue.id, input),
    onSuccess: () => invalidateIssueData(queryClient, issue.id),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (access === "component") {
      mutation.mutate({ component: component.trim() || null });
      return;
    }
    mutation.mutate({
      title: title.trim(),
      description: description.trim(),
      component: component.trim() || null,
      severity,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {mutation.isError
        ? <Alert tone="error" title="Changes not saved">{errorMessage(mutation.error)}</Alert>
        : null}
      {access === "full"
        ? (
          <>
            <Field label="Title" htmlFor={`edit-title-${issue.id}`} required>
              <Input
                id={`edit-title-${issue.id}`}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={500}
                required
              />
            </Field>
            <Field label="Description" htmlFor={`edit-description-${issue.id}`} required>
              <Textarea
                id={`edit-description-${issue.id}`}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                required
              />
            </Field>
          </>
        )
        : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Component" htmlFor={`edit-component-${issue.id}`}>
          <Input
            id={`edit-component-${issue.id}`}
            value={component}
            onChange={(event) => setComponent(event.target.value)}
            maxLength={500}
            placeholder="windshield"
          />
        </Field>
        {access === "full"
          ? (
            <Field label="Severity" htmlFor={`edit-severity-${issue.id}`}>
              <Select
                id={`edit-severity-${issue.id}`}
                value={severity}
                onChange={(event) => setSeverity(event.target.value as Severity)}
              >
                {SEVERITIES.map((value) => (
                  <option key={value} value={value}>{severityLabels[value]}</option>
                ))}
              </Select>
            </Field>
          )
          : null}
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {mutation.isSuccess
            ? "Changes saved."
            : "Changes are written to the issue audit timeline."}
        </p>
        <Button
          type="submit"
          size="sm"
          loading={mutation.isPending}
          icon={<Save className="size-4" aria-hidden="true" />}
        >
          Save changes
        </Button>
      </div>
    </form>
  );
}
