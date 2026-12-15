import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import type { PersonDto, PersonFilters, Role } from "../../../models/people.ts";
import { ROLES } from "../../../models/people.ts";
import { usePeopleQuery } from "../../hooks/use-people-query.ts";
import { useProfile } from "../../libs/ProfileContext.tsx";
import { roleLabels } from "../../libs/labels.ts";
import { SearchForm } from "../../components/SearchForm.tsx";
import { PageHeader } from "../../components/ui/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { AccessDenied } from "../../components/AccessDenied.tsx";
import { ErrorState, LoadingState } from "../../components/ui/States.tsx";
import { Field, Select } from "../../components/ui/Form.tsx";
import { TablePagination } from "../../components/ui/TablePagination.tsx";
import { PersonFormDialog } from "./PersonFormDialog.tsx";
import { PeopleResults } from "./-components/PeopleResults.tsx";

export function PeoplePage() {
  const { isServiceManager, profile } = useProfile();
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [active, setActive] = useState<"all" | "true" | "false">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PersonDto | null>(null);
  const [page, setPage] = useState(1);

  const filters: PersonFilters = {
    query: query || undefined,
    role: role || undefined,
    active: active === "all" ? undefined : active === "true",
  };
  const peopleQuery = usePeopleQuery(
    filters,
    { page, pageSize: 5 },
    { enabled: isServiceManager },
  );

  function applySearch() {
    setQuery(searchInput.trim());
    setPage(1);
  }

  if (!isServiceManager) {
    return (
      <div>
        <PageHeader
          eyebrow="Directory"
          title="People"
          description="Manage the operations directory."
        />
        <AccessDenied />
      </div>
    );
  }

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(person: PersonDto) {
    setEditing(person);
    setDialogOpen(true);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Directory"
        title="People"
        description="Pilots, mechanics, and service managers. Deactivate rather than delete."
        actions={
          <Button onClick={openCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
            Add person
          </Button>
        }
      />

      <Card className="mb-4 px-4 py-3">
        <SearchForm
          id="people-search"
          label="Search"
          placeholder="Search by name"
          value={searchInput}
          onChange={setSearchInput}
          onSubmit={applySearch}
          className="mb-3"
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[14rem_14rem]">
          <Field label="Role" htmlFor="people-role-filter">
            <Select
              id="people-role-filter"
              value={role}
              onChange={(event) => {
                setRole(event.target.value as Role | "");
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              {ROLES.map((value) => <option key={value} value={value}>{roleLabels[value]}</option>)}
            </Select>
          </Field>
          <Field label="Activity" htmlFor="people-active-filter">
            <Select
              id="people-active-filter"
              value={active}
              onChange={(event) => {
                setActive(event.target.value as "all" | "true" | "false");
                setPage(1);
              }}
            >
              <option value="all">All people</option>
              <option value="true">Active only</option>
              <option value="false">Inactive only</option>
            </Select>
          </Field>
        </div>
      </Card>

      {peopleQuery.isPending ? <LoadingState label="Loading directory…" /> : null}
      {peopleQuery.isError
        ? (
          <ErrorState
            error={peopleQuery.error}
            onRetry={() => void peopleQuery.refetch()}
            title="Unable to load people"
          />
        )
        : null}
      {peopleQuery.data
        ? (
          <>
            <PeopleResults people={peopleQuery.data.items} onEdit={openEdit} />
            <TablePagination pagination={peopleQuery.data.pagination} onPageChange={setPage} />
          </>
        )
        : null}

      {dialogOpen
        ? (
          <PersonFormDialog
            open
            person={editing}
            currentPersonId={profile.person.id}
            onClose={() => setDialogOpen(false)}
          />
        )
        : null}

      <div className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        Acting roles are a demo-only overlay on John Smith and are changed from the{" "}
        <Link to="/profile" className="font-medium text-blue-700 hover:text-blue-800">Profile</Link>
        {" "}
        screen.
      </div>
    </div>
  );
}
