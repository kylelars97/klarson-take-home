import { Link } from "react-router-dom";
import type { AircraftDto } from "../../../../models/aircraft.ts";
import type { Pagination } from "../../../../models/pagination.ts";
import { aircraftTypeLabels } from "../../../libs/labels.ts";
import { SectionCard } from "../../../components/ui/Card.tsx";
import { EmptyState } from "../../../components/ui/States.tsx";
import {
  AircraftTypeLabel,
  FlightStatusBadge,
  LifecycleBadge,
} from "../../../components/ui/Badge.tsx";
import {
  ClickableTableRow,
  Table,
  TableShell,
  Td,
  Th,
  THead,
} from "../../../components/ui/Table.tsx";
import { TablePagination } from "../../../components/ui/TablePagination.tsx";

interface AircraftStatusCardProps {
  aircraft: AircraftDto[];
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

export function AircraftStatusCard({
  aircraft,
  pagination,
  onPageChange,
}: AircraftStatusCardProps) {
  return (
    <SectionCard
      title="Aircraft status"
      description="Derived flight clearance for every active aircraft."
      actions={
        <Link to="/aircraft" className="text-sm font-medium text-blue-700 hover:text-blue-800">
          View fleet
        </Link>
      }
      bodyClassName="p-0"
    >
      {aircraft.length === 0
        ? (
          <div className="p-4">
            <EmptyState
              title="No active aircraft"
              description="Add an aircraft from the fleet screen to begin tracking maintenance."
            />
          </div>
        )
        : (
          <>
            <AircraftStatusTable aircraft={aircraft} />
            <TablePagination pagination={pagination} onPageChange={onPageChange} />
          </>
        )}
    </SectionCard>
  );
}

function AircraftStatusTable({ aircraft }: { aircraft: AircraftDto[] }) {
  return (
    <>
      <div className="hidden md:block">
        <TableShell className="rounded-none border-0">
          <Table>
            <THead>
              <tr>
                <Th>Tail number</Th>
                <Th>Type</Th>
                <Th>Lifecycle</Th>
                <Th>Flight status</Th>
                <Th className="text-right">Open issues</Th>
              </tr>
            </THead>
            <tbody>
              {aircraft.map((item) => (
                <ClickableTableRow key={item.id} to={`/aircraft/${item.id}`}>
                  <Td>
                    <Link
                      to={`/aircraft/${item.id}`}
                      className="font-semibold text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      {item.tailNumber}
                    </Link>
                    <p className="text-xs text-slate-500">{item.make} {item.model}</p>
                  </Td>
                  <Td>
                    <AircraftTypeLabel type={item.type} />
                  </Td>
                  <Td>
                    <LifecycleBadge lifecycle={item.lifecycle} />
                  </Td>
                  <Td>
                    <FlightStatusBadge status={item.flightStatus} />
                  </Td>
                  <Td className="text-right tabular-nums">{item.openIssueCount}</Td>
                </ClickableTableRow>
              ))}
            </tbody>
          </Table>
        </TableShell>
      </div>
      <ul className="divide-y divide-slate-100 md:hidden">
        {aircraft.map((item) => (
          <li key={item.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link to={`/aircraft/${item.id}`} className="text-sm font-semibold text-slate-900">
                  {item.tailNumber}
                </Link>
                <p className="text-xs text-slate-500">
                  {aircraftTypeLabels[item.type]} · {item.make} {item.model}
                </p>
              </div>
              <FlightStatusBadge status={item.flightStatus} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <LifecycleBadge lifecycle={item.lifecycle} />
              <span>{item.openIssueCount} open issue{item.openIssueCount === 1 ? "" : "s"}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
