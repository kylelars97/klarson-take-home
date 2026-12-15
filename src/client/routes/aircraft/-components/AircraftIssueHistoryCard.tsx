import { Link } from "react-router-dom";
import type { IssueDto } from "../../../../models/issues.ts";
import { formatDateTime, formatScheduleRange } from "../../../libs/format.ts";
import { SectionCard } from "../../../components/ui/Card.tsx";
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

export function AircraftIssueHistoryCard({ issues }: { issues: IssueDto[] }) {
  return (
    <SectionCard title="Issue history" description="Every issue recorded against this airframe.">
      {issues.length === 0
        ? (
          <EmptyState
            title="No issues recorded"
            description="This aircraft has no maintenance issues in its history."
          />
        )
        : <AircraftIssueHistory issues={issues} />}
    </SectionCard>
  );
}

function AircraftIssueHistory({ issues }: { issues: IssueDto[] }) {
  return (
    <>
      <div className="hidden md:block">
        <TableShell>
          <Table>
            <THead>
              <tr>
                <Th>Issue</Th>
                <Th>Severity</Th>
                <Th>Status</Th>
                <Th>Assigned</Th>
                <Th>Schedule</Th>
              </tr>
            </THead>
            <tbody>
              {issues.map((issue) => (
                <ClickableTableRow key={issue.id} to={`/issues/${issue.id}`}>
                  <Td>
                    <Link
                      to={`/issues/${issue.id}`}
                      className="font-medium text-slate-900 hover:text-blue-700"
                    >
                      {issue.title}
                    </Link>
                    <p className="text-xs text-slate-500">{formatDateTime(issue.observedAt)}</p>
                  </Td>
                  <Td>
                    <SeverityBadge severity={issue.severity} />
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
          <li key={issue.id} className="py-2.5">
            <div className="flex items-start justify-between gap-2">
              <Link to={`/issues/${issue.id}`} className="text-sm font-medium text-slate-900">
                {issue.title}
              </Link>
              <SeverityBadge severity={issue.severity} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <IssueStatusBadge status={issue.status} />
              <span className="text-xs text-slate-500">{formatDateTime(issue.observedAt)}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
