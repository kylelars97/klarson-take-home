import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserCheck } from "lucide-react";
import type { IssueDto } from "../../../models/issues.ts";
import { usePeopleQuery } from "../../hooks/use-people-query.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { invalidateIssueData } from "../../libs/invalidate.ts";
import { canManageIssues, isOpenStatus } from "../../libs/permissions.ts";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert, EmptyState, LoadingState } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";

export function IssueAssignmentsPanel({ issue }: { issue: IssueDto }) {
  const { actingRole } = useProfile();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string[]>(() =>
    issue.assignments.map((person) => person.id)
  );

  const mechanicsQuery = usePeopleQuery(
    { role: "mechanic", active: true },
    { page: 1, pageSize: 100 },
    { enabled: canManageIssues(actingRole) && isOpenStatus(issue.status) },
  );

  useEffect(() => {
    setSelected(issue.assignments.map((person) => person.id));
  }, [issue.assignments]);

  const mutation = useMutation({
    mutationFn: (mechanicIds: string[]) => api.setAssignments(issue.id, mechanicIds),
    onSuccess: () => invalidateIssueData(queryClient, issue.id),
  });

  if (!canManageIssues(actingRole) || !isOpenStatus(issue.status)) return null;

  function toggle(mechanicId: string) {
    setSelected((current) =>
      current.includes(mechanicId)
        ? current.filter((id) => id !== mechanicId)
        : [...current, mechanicId]
    );
  }

  return (
    <SectionCard
      title="Assigned mechanics"
      description="Only active mechanics may be assigned. Overlaps are allowed."
    >
      <div className="space-y-3">
        {mutation.isError
          ? <Alert tone="error" title="Assignments not saved">{errorMessage(mutation.error)}</Alert>
          : null}
        {mechanicsQuery.isPending ? <LoadingState label="Loading mechanics…" /> : null}
        {mechanicsQuery.isError
          ? <Alert tone="error">{errorMessage(mechanicsQuery.error)}</Alert>
          : null}
        {mechanicsQuery.data?.items.length === 0
          ? (
            <EmptyState
              title="No active mechanics"
              description="Add or reactivate a mechanic in the People screen."
            />
          )
          : null}
        {mechanicsQuery.data && mechanicsQuery.data.items.length > 0
          ? (
            <fieldset className="space-y-1.5">
              <legend className="sr-only">Select assigned mechanics</legend>
              {mechanicsQuery.data.items.map((mechanic) => (
                <label
                  key={mechanic.id}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(mechanic.id)}
                    onChange={() => toggle(mechanic.id)}
                    className="size-4 rounded border-slate-300 text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  />
                  {mechanic.name}
                </label>
              ))}
            </fieldset>
          )
          : null}
        <Button
          size="sm"
          loading={mutation.isPending}
          onClick={() => mutation.mutate(selected)}
          disabled={mechanicsQuery.data === undefined}
          icon={<UserCheck className="size-4" aria-hidden="true" />}
        >
          Save assignments
        </Button>
        <p className="text-xs text-slate-500">
          {selected.length === 0
            ? "No mechanics selected."
            : `${selected.length} mechanic${selected.length === 1 ? "" : "s"} selected.`}
        </p>
      </div>
    </SectionCard>
  );
}
