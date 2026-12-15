import type { AircraftDto } from "../../../../models/aircraft.ts";
import type { IssueStatus, Severity } from "../../../../models/issues.ts";
import { ISSUE_STATUSES, SEVERITIES } from "../../../../models/issues.ts";
import { issueStatusLabels, severityLabels } from "../../../libs/labels.ts";
import { SearchForm } from "../../../components/SearchForm.tsx";
import { Card } from "../../../components/ui/Card.tsx";
import { Field, Select } from "../../../components/ui/Form.tsx";

interface IssuesFilterCardProps {
  status: IssueStatus | "";
  severity: Severity | "";
  aircraftId: string;
  unscheduledOnly: boolean;
  aircraft: AircraftDto[];
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearch: () => void;
  onStatusChange: (status: IssueStatus | "") => void;
  onSeverityChange: (severity: Severity | "") => void;
  onAircraftChange: (aircraftId: string) => void;
  onUnscheduledChange: (unscheduled: boolean) => void;
}

export function IssuesFilterCard({
  status,
  severity,
  aircraftId,
  unscheduledOnly,
  aircraft,
  searchInput,
  onSearchInputChange,
  onSearch,
  onStatusChange,
  onSeverityChange,
  onAircraftChange,
  onUnscheduledChange,
}: IssuesFilterCardProps) {
  return (
    <Card className="mb-4 px-4 py-3">
      <SearchForm
        id="issues-search"
        label="Search"
        placeholder="Title, description, component, or tail number"
        value={searchInput}
        onChange={onSearchInputChange}
        onSubmit={onSearch}
        className="mb-3"
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Status" htmlFor="filter-status">
          <Select
            id="filter-status"
            value={status}
            onChange={(event) => onStatusChange(event.target.value as IssueStatus | "")}
          >
            <option value="">All statuses</option>
            {ISSUE_STATUSES.map((value) => (
              <option key={value} value={value}>{issueStatusLabels[value]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Severity" htmlFor="filter-severity">
          <Select
            id="filter-severity"
            value={severity}
            onChange={(event) => onSeverityChange(event.target.value as Severity | "")}
          >
            <option value="">All severities</option>
            {SEVERITIES.map((value) => (
              <option key={value} value={value}>{severityLabels[value]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Aircraft" htmlFor="filter-aircraft">
          <Select
            id="filter-aircraft"
            value={aircraftId}
            onChange={(event) => onAircraftChange(event.target.value)}
          >
            <option value="">All aircraft</option>
            {aircraft.map((item) => <option key={item.id} value={item.id}>{item.tailNumber}
            </option>)}
          </Select>
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={unscheduledOnly}
            onChange={(event) => onUnscheduledChange(event.target.checked)}
            className="size-4 rounded border-slate-300 text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          />
          Unscheduled only
        </label>
      </div>
    </Card>
  );
}
