import { Pencil, Users } from "lucide-react";
import type { PersonDto } from "../../../../models/people.ts";
import { formatDate } from "../../../libs/format.ts";
import { Button } from "../../../components/ui/Button.tsx";
import { Card } from "../../../components/ui/Card.tsx";
import { EmptyState } from "../../../components/ui/States.tsx";
import { ActiveBadge, RoleBadge } from "../../../components/ui/Badge.tsx";
import {
  ClickableTableRow,
  Table,
  TableShell,
  Td,
  Th,
  THead,
} from "../../../components/ui/Table.tsx";

interface PeopleResultsProps {
  people: PersonDto[];
  onEdit: (person: PersonDto) => void;
}

export function PeopleResults({ people, onEdit }: PeopleResultsProps) {
  if (people.length === 0) {
    return (
      <EmptyState
        icon={<Users className="size-5" aria-hidden="true" />}
        title="No people match these filters"
        description="Adjust the filters or add a person to the directory."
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
                <Th>Name</Th>
                <Th>Directory role</Th>
                <Th>Status</Th>
                <Th>Added</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </THead>
            <tbody>
              {people.map((person) => (
                <ClickableTableRow
                  key={person.id}
                  onActivate={() => onEdit(person)}
                >
                  <Td className="font-medium text-slate-900">{person.name}</Td>
                  <Td>
                    <RoleBadge role={person.role} />
                  </Td>
                  <Td>
                    <ActiveBadge active={person.active} />
                  </Td>
                  <Td className="text-xs text-slate-500">{formatDate(person.createdAt)}</Td>
                  <Td className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onEdit(person)}
                      icon={<Pencil className="size-3.5" aria-hidden="true" />}
                    >
                      Edit
                    </Button>
                  </Td>
                </ClickableTableRow>
              ))}
            </tbody>
          </Table>
        </TableShell>
      </div>
      <ul className="divide-y divide-slate-100 md:hidden">
        {people.map((person) => (
          <li key={person.id} className="flex items-start justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">{person.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <RoleBadge role={person.role} />
                <ActiveBadge active={person.active} />
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                onEdit(person)}
            >
              Edit
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
