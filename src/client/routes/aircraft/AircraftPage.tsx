import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Plane, Plus, Search, SearchX } from "lucide-react";
import type {
  AircraftDto,
  AircraftFilters,
  AircraftLifecycle,
  FlightStatus,
} from "../../../models/aircraft.ts";
import { AIRCRAFT_LIFECYCLES, FLIGHT_STATUSES } from "../../../models/aircraft.ts";
import { useAircraftQuery } from "../../hooks/use-aircraft-query.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { flightStatusLabels, lifecycleLabels } from "../../libs/labels.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { Field, Input, Select } from "../../components/ui/Form.tsx";
import {
  AircraftTypeLabel,
  FlightStatusBadge,
  LifecycleBadge,
} from "../../components/ui/Badge.tsx";
import { ClickableTableRow, Table, TableShell, Td, Th, THead } from "../../components/ui/Table.tsx";
import { TablePagination } from "../../components/ui/TablePagination.tsx";
import { AircraftFormDialog } from "./AircraftFormDialog.tsx";

export function AircraftPage() {
  const { isServiceManager } = useProfile();
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [flightStatus, setFlightStatus] = useState<FlightStatus | "">("");
  const [lifecycle, setLifecycle] = useState<AircraftLifecycle | "">("");
  const [showCreate, setShowCreate] = useState(false);
  const [page, setPage] = useState(1);

  const filters: AircraftFilters = {
    query: query || undefined,
    flightStatus: flightStatus || undefined,
    lifecycle: lifecycle || undefined,
  };
  const aircraftQuery = useAircraftQuery(filters, { page, pageSize: 5 });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(searchInput.trim());
    setPage(1);
  }

  function clearFilters() {
    setSearchInput("");
    setQuery("");
    setFlightStatus("");
    setLifecycle("");
    setPage(1);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Fleet"
        title="Aircraft"
        description="Tail numbers, type details, derived flight clearance, and maintenance state."
        actions={isServiceManager
          ? (
            <Button
              onClick={() => setShowCreate(true)}
              icon={<Plus className="size-4" aria-hidden="true" />}
            >
              Add aircraft
            </Button>
          )
          : undefined}
      />

      <Card className="mb-4 px-4 py-3">
        <form
          onSubmit={handleSearch}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]"
        >
          <Field label="Search" htmlFor="aircraft-search">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="aircraft-search"
                className="pl-8"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tail number, make, or model"
              />
            </div>
          </Field>
          <Field label="Flight status" htmlFor="aircraft-flight-filter">
            <Select
              id="aircraft-flight-filter"
              value={flightStatus}
              onChange={(event) => {
                setFlightStatus(event.target.value as FlightStatus | "");
                setPage(1);
              }}
            >
              <option value="">All flight states</option>
              {FLIGHT_STATUSES.map((value) => (
                <option key={value} value={value}>{flightStatusLabels[value]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Lifecycle" htmlFor="aircraft-lifecycle-filter">
            <Select
              id="aircraft-lifecycle-filter"
              value={lifecycle}
              onChange={(event) => {
                setLifecycle(event.target.value as AircraftLifecycle | "");
                setPage(1);
              }}
            >
              <option value="">All lifecycles</option>
              {AIRCRAFT_LIFECYCLES.map((value) => (
                <option key={value} value={value}>{lifecycleLabels[value]}</option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end gap-2 pb-0.5">
            <Button type="submit" size="md">Apply</Button>
            <Button type="button" variant="ghost" size="md" onClick={clearFilters}>Reset</Button>
          </div>
        </form>
      </Card>

      {aircraftQuery.isPending ? <LoadingState label="Loading aircraft…" /> : null}
      {aircraftQuery.isError
        ? (
          <ErrorState
            error={aircraftQuery.error}
            onRetry={() => void aircraftQuery.refetch()}
            title="Unable to load aircraft"
          />
        )
        : null}
      {aircraftQuery.data
        ? (
          <>
            <AircraftResults aircraft={aircraftQuery.data.items} />
            <TablePagination
              pagination={aircraftQuery.data.pagination}
              onPageChange={setPage}
            />
          </>
        )
        : null}

      {showCreate ? <AircraftFormDialog open onClose={() => setShowCreate(false)} /> : null}
    </div>
  );
}

function AircraftResults({ aircraft }: { aircraft: AircraftDto[] }) {
  if (aircraft.length === 0) {
    return (
      <EmptyState
        icon={<SearchX className="size-5" aria-hidden="true" />}
        title="No aircraft match these filters"
        description="Reset the filters or add an aircraft to the fleet."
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
                <Th>Tail number</Th>
                <Th>Type</Th>
                <Th>Make / model</Th>
                <Th>Year</Th>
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
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      <Plane className="size-3.5 text-slate-400" aria-hidden="true" />
                      {item.tailNumber}
                    </Link>
                  </Td>
                  <Td>
                    <AircraftTypeLabel type={item.type} />
                  </Td>
                  <Td>{item.make} {item.model}</Td>
                  <Td className="tabular-nums">{item.year}</Td>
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
                  {item.make} {item.model} · {item.year}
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
    </Card>
  );
}
