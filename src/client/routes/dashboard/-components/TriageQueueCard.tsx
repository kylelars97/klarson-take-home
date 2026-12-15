import { Link } from "react-router-dom";
import type { IssueDto } from "../../../../models/issues.ts";
import type { Pagination } from "../../../../models/pagination.ts";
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
import { TablePagination } from "../../../components/ui/TablePagination.tsx";

interface TriageQueueCardProps {
  issues: IssueDto[];
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

export function TriageQueueCard({
  issues,
  pagination,
  onPageChange,
}: TriageQueueCardProps) {
  return (
    <SectionCard
      title="Triage queue"
      description="Unscheduled first, then highest severity, then oldest report."
      actions={
        <Link to="/issues" className="text-sm font-medium text-blue-700 hover:text-blue-800">
          All issues
        </Link>
      }
      bodyClassName="p-0"
    >
      {issues.length === 0
        ? (
          <div className="p-4">
            <EmptyState
              title="No unresolved issues"
              description="Every aircraft is clear. New reports will appear here for triage."
            />
          </div>
        )
        : (
          <>
            <TriageTable issues={issues} />
            <TablePagination pagination={pagination} onPageChange={onPageChange} />
          </>
        )}
    </SectionCard>
  );
}

function TriageTable({ issues }: { issues: IssueDto[] }) {
  return (
    <>
      <div className="hidden md:block">
        <TableShell className="rounded-none border-0">
          <Table>
            <THead>
              <tr>
                <Th>Severity</Th>
                <Th>Issue</Th>
                <Th>Aircraft</Th>
                <Th>Status</Th>
                <Th>Observed</Th>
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
                      {issue.component ?? "No component noted"}
                    </p>
                  </Td>
                  <Td>
                    <Link
                      to={`/aircraft/${issue.aircraftId}`}
                      className="text-blue-700 hover:text-blue-800"
                    >
                      {issue.aircraftTailNumber}
                    </Link>
                  </Td>
                  <Td>
                    <IssueStatusBadge status={issue.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-slate-500">
                    {formatDateTime(issue.observedAt)}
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
              {issue.aircraftTailNumber} · observed {formatDateTime(issue.observedAt)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <IssueStatusBadge status={issue.status} />
              <span className="text-xs text-slate-500">
                {formatScheduleRange(issue.scheduleStart, issue.scheduleEnd)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
