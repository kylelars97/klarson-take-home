import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, RotateCcw, ShieldOff } from "lucide-react";
import type { AircraftLifecycle } from "../../../models/aircraft.ts";
import { api, errorMessage } from "../../libs/api-client.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { invalidateAircraftData } from "../../libs/invalidate.ts";
import { aircraftTypeLabels } from "../../libs/labels.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Alert, ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.tsx";
import { useAircraftDetailQuery } from "./-hooks/use-aircraft-detail-query.ts";
import { AircraftFormDialog } from "./AircraftFormDialog.tsx";
import { AircraftStatusCard } from "./-components/AircraftStatusCard.tsx";
import { AircraftIssueHistoryCard } from "./-components/AircraftIssueHistoryCard.tsx";
import { AircraftServiceHistoryCard } from "./-components/AircraftServiceHistoryCard.tsx";
import { AircraftAuditCard } from "./-components/AircraftAuditCard.tsx";
import { OperationalNotesCard } from "./-components/OperationalNotesCard.tsx";

export function AircraftDetailPage() {
  const { aircraftId = "" } = useParams();
  const { isServiceManager } = useProfile();
  const queryClient = useQueryClient();
  const [showEdit, setShowEdit] = useState(false);
  const [lifecycleAction, setLifecycleAction] = useState<AircraftLifecycle | null>(null);

  const query = useAircraftDetailQuery(aircraftId);

  const lifecycleMutation = useMutation({
    mutationFn: (lifecycle: AircraftLifecycle) => api.updateAircraft(aircraftId, { lifecycle }),
    onSuccess: async () => {
      setLifecycleAction(null);
      await invalidateAircraftData(queryClient);
    },
  });

  if (query.isPending) return <LoadingState label="Loading aircraft history…" />;
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        onRetry={() => void query.refetch()}
        title="Unable to load this aircraft"
      />
    );
  }

  const { aircraft, issues, serviceRecords, events } = query.data;
  const isRetired = aircraft.lifecycle === "retired";
  const lifecycleConfig = lifecycleAction === "retired"
    ? {
      title: "Retire this aircraft?",
      description:
        "Retired aircraft leave the operating fleet. Open issues stay on its record and remain available if it is reactivated.",
      confirmLabel: "Retire aircraft",
      tone: "danger" as const,
    }
    : {
      title: "Reactivate this aircraft?",
      description: "The aircraft returns to the operating fleet and its clearance is recalculated.",
      confirmLabel: "Reactivate aircraft",
      tone: "primary" as const,
    };

  function openLifecycle(action: AircraftLifecycle) {
    lifecycleMutation.reset();
    setLifecycleAction(action);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Aircraft record"
        backLink={
          <Link
            to="/aircraft"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to fleet
          </Link>
        }
        title={aircraft.tailNumber}
        description={`${
          aircraftTypeLabels[aircraft.type]
        } · ${aircraft.make} ${aircraft.model} · ${aircraft.year}`}
        actions={isServiceManager
          ? (
            <>
              <Button
                variant="secondary"
                onClick={() => setShowEdit(true)}
                icon={<Pencil className="size-4" aria-hidden="true" />}
              >
                Edit
              </Button>
              {isRetired
                ? (
                  <Button
                    onClick={() => openLifecycle("active")}
                    icon={<RotateCcw className="size-4" aria-hidden="true" />}
                  >
                    Reactivate
                  </Button>
                )
                : (
                  <Button
                    variant="danger"
                    onClick={() => openLifecycle("retired")}
                    icon={<ShieldOff className="size-4" aria-hidden="true" />}
                  >
                    Retire
                  </Button>
                )}
            </>
          )
          : undefined}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-4">
          <AircraftStatusCard aircraft={aircraft} />
          <AircraftIssueHistoryCard issues={issues} />
          <AircraftServiceHistoryCard serviceRecords={serviceRecords} issues={issues} />
          <AircraftAuditCard events={events} />
        </div>
        <aside className="space-y-4">
          <OperationalNotesCard />
        </aside>
      </div>

      {showEdit
        ? (
          <AircraftFormDialog
            open
            aircraft={aircraft}
            onClose={() => setShowEdit(false)}
          />
        )
        : null}

      {lifecycleAction !== null
        ? (
          <ConfirmDialog
            open
            title={lifecycleConfig.title}
            description={lifecycleConfig.description}
            confirmLabel={lifecycleConfig.confirmLabel}
            tone={lifecycleConfig.tone}
            pending={lifecycleMutation.isPending}
            error={lifecycleMutation.isError ? errorMessage(lifecycleMutation.error) : null}
            onCancel={() => setLifecycleAction(null)}
            onConfirm={() => {
              if (lifecycleAction) lifecycleMutation.mutate(lifecycleAction);
            }}
          >
            {lifecycleAction === "retired" && aircraft.openIssueCount > 0
              ? (
                <Alert tone="warning">
                  This aircraft has {aircraft.openIssueCount}{" "}
                  unresolved issue{aircraft.openIssueCount === 1 ? "" : "s"}. They will remain open
                  on the retired aircraft and will still be visible if it is reactivated.
                </Alert>
              )
              : null}
          </ConfirmDialog>
        )
        : null}
    </div>
  );
}
