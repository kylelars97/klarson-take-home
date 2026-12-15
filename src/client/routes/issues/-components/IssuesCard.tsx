import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import type { IssueDto } from "../../../../models/issues.ts";
import { formatScheduleRange } from "../../../libs/format.ts";
import { LinkButton } from "../../../components/ui/LinkButton.tsx";
import { Card } from "../../../components/ui/Card.tsx";
import { EmptyState } from "../../../components/ui/States.tsx";
import { IssueStatusBadge, SeverityBadge } from "../../../components/ui/Badge.tsx";
import {
  ClickableTableRow,
  Table,
  TableShell,
  Td,
  Th,
  THead,
} from "../../../components/ui/Table.tsx";

export function IssuesCard({ issues }: { issues: IssueDto[] }) {
  if (issues.length === 0) {
    return (
      <EmptyState
        icon={<SearchX className="size-5" aria-hidden="true" />}
        title="No issues match these filters"
        description="Broaden the filters or report a new issue against an active aircraft."
        action={
          <LinkButton to="/issues/new" size="sm" variant="secondary">Report issue</LinkButton>
        }
      />
    );
  }

  return (
    <Card>
      <div className="hidden md:block">
        <TableShell className="rounded-none border-0">
          <Table>
            <THead>
              <tr>
                <Th>Severity</Th>
                <Th>Issue</Th>
                <Th>Aircraft</Th>
                <Th>Status</Th>
                <Th>Assignees</Th>
                <Th>Schedule</Th>
              </tr>
            </THead>
            <tbody>
              {issues.map((issue) => (
                <ClickableTableRow key={issue.id} to={`/issues/${issue.id}`}>
                  <Td>
                    <SeverityBadge severity={issue.severity} />
                  </Td>
                  <Td>
                    <Link
                      to={`/issues/${issue.id}`}
                      className="font-medium text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      {issue.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {issue.component ? `Component: ${issue.component}` : "No component noted"}
                    </p>
                  </Td>
                  <Td>
                    <Link
                      to={`/aircraft/${issue.aircraftId}`}
                      className="text-blue-700 hover:text-blue-800"
                    >
                      {issue.aircraftTailNumber}
                    </Link>
                    <p className="text-xs text-slate-500">Reported by {issue.reporterName}</p>
                  </Td>
                  <Td>
                    <IssueStatusBadge status={issue.status} />
                  </Td>
                  <Td className="text-xs text-slate-600">
                    {issue.assignments.length === 0
                      ? "Unassigned"
                      : issue.assignments.map((person) => person.name).join(", ")}
                  </Td>
                  <Td className="text-xs text-slate-500">
                    {formatScheduleRange(issue.scheduleStart, issue.scheduleEnd)}
                  </Td>
                </ClickableTableRow>
              ))}
            </tbody>
          </Table>
        </TableShell>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {issues.map((issue) => (
          <li key={issue.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <Link to={`/issues/${issue.id}`} className="text-sm font-semibold text-slate-900">
                {issue.title}
              </Link>
              <SeverityBadge severity={issue.severity} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {issue.aircraftTailNumber} · {issue.component ?? "No component noted"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <IssueStatusBadge status={issue.status} />
              <span className="text-xs text-slate-500">
                {formatScheduleRange(issue.scheduleStart, issue.scheduleEnd)}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {issue.assignments.length === 0
                ? "Unassigned"
                : `Assigned to ${issue.assignments.map((person) => person.name).join(", ")}`}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
