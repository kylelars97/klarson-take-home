import { useState } from "react";
import { Plus } from "lucide-react";
import type { IssueFilters, IssueStatus, Severity } from "../../../models/issues.ts";
import { useAircraftQuery } from "../../hooks/use-aircraft-query.ts";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { LinkButton } from "../../components/ui/LinkButton.tsx";
import { ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { TablePagination } from "../../components/ui/TablePagination.tsx";
import { useIssuesQuery } from "./-hooks/use-issues-query.ts";
import { IssuesFilterCard } from "./-components/IssuesFilterCard.tsx";
import { IssuesCard } from "./-components/IssuesCard.tsx";

export function IssuesPage() {
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<IssueStatus | "">("");
  const [severity, setSeverity] = useState<Severity | "">("");
  const [aircraftId, setAircraftId] = useState("");
  const [unscheduledOnly, setUnscheduledOnly] = useState(false);
  const [page, setPage] = useState(1);

  const filters: IssueFilters = {
    query: query || undefined,
    status: status || undefined,
    severity: severity || undefined,
    aircraftId: aircraftId || undefined,
    unscheduled: unscheduledOnly || undefined,
  };
  const issuesQuery = useIssuesQuery(filters, { page, pageSize: 8 });
  const aircraftQuery = useAircraftQuery({}, { page: 1, pageSize: 100 });

  function applySearch() {
    setQuery(searchInput.trim());
    setPage(1);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Maintenance"
        title="Issues"
        description="Every reported defect and repair, from triage through final service record."
        actions={
          <LinkButton to="/issues/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Report issue
          </LinkButton>
        }
      />

      <IssuesFilterCard
        status={status}
        severity={severity}
        aircraftId={aircraftId}
        unscheduledOnly={unscheduledOnly}
        aircraft={aircraftQuery.data?.items ?? []}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSearch={applySearch}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
        onSeverityChange={(value) => {
          setSeverity(value);
          setPage(1);
        }}
        onAircraftChange={(value) => {
          setAircraftId(value);
          setPage(1);
        }}
        onUnscheduledChange={(value) => {
          setUnscheduledOnly(value);
          setPage(1);
        }}
      />

      {issuesQuery.isPending ? <LoadingState label="Loading issues…" /> : null}
      {issuesQuery.isError
        ? (
          <ErrorState
            error={issuesQuery.error}
            onRetry={() => void issuesQuery.refetch()}
            title="Unable to load issues"
          />
        )
        : null}
      {issuesQuery.data
        ? (
          <>
            <IssuesCard issues={issuesQuery.data.items} />
            <TablePagination
              pagination={issuesQuery.data.pagination}
              onPageChange={setPage}
            />
          </>
        )
        : null}
    </div>
  );
}
