import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info, ShieldCheck } from "lucide-react";
import type { Role } from "../../../models/people.ts";
import { ROLES } from "../../../models/people.ts";
import { errorMessage } from "../../libs/api-client.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { roleLabels } from "../../libs/labels.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { SectionCard } from "../../components/ui/Card.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { ActiveBadge, RoleBadge } from "../../components/ui/Badge.tsx";

const roleDescriptions: Record<Role, string> = {
  pilot: "Report issues and read all operational records.",
  mechanic:
    "Report, edit assigned drafts and components, start assigned repairs, and finalize in-progress work.",
  service_manager:
    "Full triage, scheduling, assignment, resolution, and administration of aircraft and people.",
};

export function ProfilePage() {
  const { profile, actingRole, setActingRole, isSwitchingRole } = useProfile();
  const queryClient = useQueryClient();
  const [selectedRole, setSelectedRole] = useState<Role>(actingRole);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => setSelectedRole(actingRole), [actingRole]);

  const refreshMutation = useMutation({
    mutationFn: async (role: Role) => {
      await setActingRole(role);
      await queryClient.invalidateQueries();
    },
    onSuccess: () => setSaved(true),
  });

  async function handleSave() {
    setError(null);
    setSaved(false);
    try {
      await refreshMutation.mutateAsync(selectedRole);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Review the demo operator identity and choose the acting role used for permissions."
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <SectionCard
          title="Acting role"
          description="Role-dependent navigation and actions update immediately after saving."
        >
          <fieldset className="space-y-2">
            <legend className="sr-only">Choose acting role</legend>
            {ROLES.map((role) => (
              <label
                key={role}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition-colors ${
                  selectedRole === role
                    ? "border-blue-300 bg-blue-50/60 ring-1 ring-inset ring-blue-100"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="acting-role"
                  value={role}
                  checked={selectedRole === role}
                  onChange={() => {
                    setSelectedRole(role);
                    setSaved(false);
                  }}
                  className="mt-0.5 size-4 text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                />
                <span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    {roleLabels[role]}
                    {actingRole === role ? <RoleBadge role={role} /> : null}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {roleDescriptions[role]}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="mt-4 space-y-3">
            {error ? <Alert tone="error" title="Role not changed">{error}</Alert> : null}
            {saved
              ? (
                <Alert tone="success">
                  Acting role updated. Navigation and permissions are refreshed.
                </Alert>
              )
              : null}
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <p className="text-xs text-slate-500">
                The server stores this selection in an HttpOnly demo cookie.
              </p>
              <Button
                onClick={() => void handleSave()}
                loading={refreshMutation.isPending || isSwitchingRole}
                disabled={selectedRole === actingRole}
                icon={<ShieldCheck className="size-4" aria-hidden="true" />}
              >
                Save acting role
              </Button>
            </div>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Demo identity">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Name
                </dt>
                <dd className="font-semibold text-slate-900">{profile.person.name}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Directory role
                </dt>
                <dd className="mt-0.5">
                  <RoleBadge role={profile.person.role} />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Directory status
                </dt>
                <dd className="mt-0.5">
                  <ActiveBadge active={profile.person.active} />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Acting role
                </dt>
                <dd className="mt-0.5">
                  <RoleBadge role={actingRole} />
                </dd>
              </div>
            </dl>
          </SectionCard>

          <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            <p className="flex items-center gap-1.5 font-semibold">
              <Info className="size-4" aria-hidden="true" /> Demo-only role switching
            </p>
            <p className="mt-1 text-xs leading-relaxed text-blue-800">
              John Smith always remains the authenticated actor with directory role{" "}
              {roleLabels[profile.person.role]}. Switching acting role is a take-home demo override,
              not production authentication. Server-side RLS still enforces every permission.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
