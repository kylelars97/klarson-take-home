import { ClipboardList } from "lucide-react";
import { SectionCard } from "../../../components/ui/Card.tsx";

export function OperationalNotesCard() {
  return (
    <SectionCard title="Operational notes">
      <ul className="space-y-2 text-sm text-slate-600">
        <li className="flex gap-2">
          <ClipboardList className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          Unresolved high-severity issues ground this aircraft immediately.
        </li>
        <li className="flex gap-2">
          <ClipboardList className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          Active repair cycles show Maintenance until the issue is resolved or cancelled.
        </li>
        <li className="flex gap-2">
          <ClipboardList className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          Retiring preserves open issues so they remain visible if the aircraft returns to service.
        </li>
      </ul>
    </SectionCard>
  );
}
