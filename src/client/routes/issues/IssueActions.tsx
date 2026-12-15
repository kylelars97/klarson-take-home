import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CirclePlay, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import type { IssueDto, IssueStatus } from "../../../models/issues.ts";
import type { Role } from "../../../models/people.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { invalidateIssueData } from "../../libs/invalidate.ts";
import {
  canCancelIssue,
  canReopenIssue,
  canResolveIssue,
  canStartIssue,
} from "../../libs/permissions.ts";
import { formatDateTime } from "../../libs/format.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Field, Textarea } from "../../components/ui/Form.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.tsx";

type ActionKind = "start" | "cancel" | "reopen" | "resolve";

export function IssueActions(
  {
    issue,
    personId,
    draftSummary,
    hasDraft,
  }: { issue: IssueDto; personId: string; draftSummary: string; hasDraft: boolean },
) {
  const { actingRole } = useProfile();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<ActionKind | null>(null);
  const [reason, setReason] = useState("");
  const [summary, setSummary] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const startAllowed = canStartIssue(actingRole, personId, issue);
  const resolveAllowed = canResolveIssue(actingRole, issue);
  const cancelAllowed = canCancelIssue(actingRole, issue);
  const reopenAllowed = canReopenIssue(actingRole, issue);

  const mutation = useMutation({
    mutationFn: (kind: ActionKind) => {
      if (kind === "start") return api.startIssue(issue.id);
      if (kind === "cancel") return api.cancelIssue(issue.id, { reason: reason.trim() });
      if (kind === "reopen") return api.reopenIssue(issue.id);
      return api.resolveIssue(issue.id, { workSummary: summary.trim() });
    },
    onSuccess: async () => {
      setAction(null);
      setReason("");
      setSummary("");
      await invalidateIssueData(queryClient, issue.id);
    },
  });

  function open(kind: ActionKind) {
    mutation.reset();
    setFormError(null);
    setReason("");
    if (kind === "resolve") setSummary(draftSummary);
    setAction(kind);
  }

  function closeAction() {
    setAction(null);
    setFormError(null);
  }

  function confirmAction() {
    if (!action) return;
    if (action === "cancel" && !reason.trim()) {
      setFormError("Cancellation reason is required.");
      return;
    }
    if (action === "resolve" && !hasDraft) {
      setFormError("A draft service record is required before resolving.");
      return;
    }
    if (action === "resolve" && !summary.trim()) {
      setFormError("Work summary is required.");
      return;
    }
    setFormError(null);
    mutation.mutate(action);
  }

  const config = action ? dialogConfig(action) : null;

  return (
    <SectionCard
      title="Actions"
      description="Available actions depend on your acting role and the issue status."
    >
      <div className="flex flex-col gap-2">
        {startAllowed
          ? (
            <Button
              onClick={() => open("start")}
              icon={<CirclePlay className="size-4" aria-hidden="true" />}
            >
              Start repair
            </Button>
          )
          : null}
        {resolveAllowed
          ? (
            <Button
              onClick={() => open("resolve")}
              icon={<ShieldCheck className="size-4" aria-hidden="true" />}
            >
              Resolve issue
            </Button>
          )
          : null}
        {reopenAllowed
          ? (
            <Button
              variant="warning"
              onClick={() => open("reopen")}
              icon={<RotateCcw className="size-4" aria-hidden="true" />}
            >
              Reopen issue
            </Button>
          )
          : null}
        {cancelAllowed
          ? (
            <Button
              variant="secondary"
              onClick={() => open("cancel")}
              icon={<XCircle className="size-4 text-red-600" aria-hidden="true" />}
            >
              Cancel issue
            </Button>
          )
          : null}
        {!startAllowed && !resolveAllowed && !reopenAllowed && !cancelAllowed
          ? <p className="text-sm text-slate-500">{idleMessage(actingRole, issue.status)}</p>
          : null}
        <div className="border-t border-slate-100 pt-2 text-xs text-slate-500">
          Last updated {formatDateTime(issue.updatedAt)}
        </div>
      </div>

      {config
        ? (
          <ConfirmDialog
            open={action !== null}
            title={config.title}
            description={config.description}
            confirmLabel={config.confirmLabel}
            tone={config.tone}
            pending={mutation.isPending}
            error={mutation.isError ? errorMessage(mutation.error) : null}
            onCancel={closeAction}
            onConfirm={confirmAction}
          >
            {action === "cancel"
              ? (
                <Field label="Cancellation reason" htmlFor="cancel-reason" required>
                  <Textarea
                    id="cancel-reason"
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setFormError(null);
                    }}
                    placeholder="Why is this issue being cancelled?"
                    maxLength={500}
                  />
                </Field>
              )
              : null}
            {action === "resolve"
              ? (
                <Field
                  label="Work summary"
                  htmlFor="resolve-summary"
                  required
                  hint="Preloaded from the draft record. This becomes the final work summary."
                >
                  <Textarea
                    id="resolve-summary"
                    value={summary}
                    onChange={(event) => {
                      setSummary(event.target.value);
                      setFormError(null);
                    }}
                    placeholder="Describe the completed repair work."
                    maxLength={500}
                  />
                </Field>
              )
              : null}
            {action === "reopen"
              ? (
                <Alert tone="warning">
                  Reopening returns the issue to Reported with no schedule and grounds the aircraft
                  again. Assignments and finalized service records are retained.
                </Alert>
              )
              : null}
            {action === "start"
              ? (
                <p className="text-sm text-slate-600">
                  A draft service record will be created for this repair cycle.
                </p>
              )
              : null}
            {formError
              ? (
                <Alert tone="error">
                  {formError}
                </Alert>
              )
              : null}
          </ConfirmDialog>
        )
        : null}
    </SectionCard>
  );
}

function dialogConfig(action: ActionKind): {
  title: string;
  description: string;
  confirmLabel: string;
  tone: "primary" | "danger" | "warning";
} {
  switch (action) {
    case "start":
      return {
        title: "Start this repair?",
        description: "The issue moves to In progress and the aircraft shows maintenance status.",
        confirmLabel: "Start repair",
        tone: "primary",
      };
    case "resolve":
      return {
        title: "Resolve this issue?",
        description: "The draft service record is finalized and the issue closes.",
        confirmLabel: "Resolve issue",
        tone: "primary",
      };
    case "reopen":
      return {
        title: "Reopen this issue?",
        description: "A new repair cycle can be scheduled and started.",
        confirmLabel: "Reopen issue",
        tone: "warning",
      };
    case "cancel":
      return {
        title: "Cancel this issue?",
        description: "Cancelled issues no longer ground the aircraft and cannot be reopened.",
        confirmLabel: "Cancel issue",
        tone: "danger",
      };
  }
}

function idleMessage(role: Role, status: IssueStatus): string {
  if (status === "resolved" || status === "cancelled") {
    return status === "resolved"
      ? "This issue is resolved. Service managers may reopen it for another repair cycle."
      : "This issue is cancelled and cannot be reopened.";
  }
  if (status === "in_progress") {
    return role === "pilot"
      ? "An active mechanic or service manager must resolve this in-progress repair."
      : "No further actions are available.";
  }
  return "No actions are available for your role in this state.";
}
