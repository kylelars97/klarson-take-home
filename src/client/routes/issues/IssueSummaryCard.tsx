import { Link } from "react-router-dom";
import type { IssueDto } from "../../../models/issues.ts";
import { formatDateTime, formatScheduleRange } from "../../libs/format.ts";
import { isOpenStatus } from "../../libs/permissions.ts";
import { Card } from "../../components/ui/Card.tsx";
import { Alert } from "../../components/ui/States.tsx";
import { IssueStatusBadge, SeverityBadge } from "../../components/ui/Badge.tsx";

export function IssueSummaryCard({ issue }: { issue: IssueDto }) {
  const groundsAircraft = issue.severity === "high" && isOpenStatus(issue.status);
  return (
    <div className="space-y-3">
      {groundsAircraft
        ? (
          <Alert tone="error" title={`${issue.aircraftTailNumber} is grounded`}>
            This unresolved high-severity issue keeps the aircraft out of service until it is
            resolved or cancelled.
          </Alert>
        )
        : null}
      {issue.status === "in_progress"
        ? (
          <Alert tone="warning" title="Repair in progress">
            The aircraft shows maintenance status while this repair cycle is active.
          </Alert>
        )
        : null}
      <Card className="px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <IssueStatusBadge status={issue.status} />
          <SeverityBadge severity={issue.severity} />
          <span className="text-xs text-slate-500">
            Reported by {issue.reporterName} · {formatDateTime(issue.observedAt)}
          </span>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
          {issue.description}
        </p>
        <dl className="mt-4 grid gap-3 border-t border-slate-200 pt-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Aircraft
            </dt>
            <dd>
              <Link
                to={`/aircraft/${issue.aircraftId}`}
                className="font-medium text-blue-700 hover:text-blue-800"
              >
                {issue.aircraftTailNumber}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Component
            </dt>
            <dd className="text-slate-700">{issue.component ?? "Not specified"}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Repair window
            </dt>
            <dd className="text-slate-700">
              {formatScheduleRange(issue.scheduleStart, issue.scheduleEnd)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Assignments
            </dt>
            <dd className="text-slate-700">
              {issue.assignments.length === 0
                ? "Unassigned"
                : issue.assignments.map((person) => person.name).join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Created
            </dt>
            <dd className="text-slate-700">{formatDateTime(issue.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Updated
            </dt>
            <dd className="text-slate-700">{formatDateTime(issue.updatedAt)}</dd>
          </div>
        </dl>
        {issue.status === "cancelled" && issue.cancellationReason
          ? (
            <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
              Cancelled: {issue.cancellationReason}
            </p>
          )
          : null}
      </Card>
    </div>
  );
}
