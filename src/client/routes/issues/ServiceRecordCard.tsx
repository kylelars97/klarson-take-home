import type { ServiceRecordDto } from "../../../models/service-records.ts";
import { formatDateTime } from "../../libs/format.ts";
import { Card } from "../../components/ui/Card.tsx";
import { ServiceRecordBadge } from "../../components/ui/Badge.tsx";

export function ServiceRecordCard({ record }: { record: ServiceRecordDto }) {
  return (
    <Card className="px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Cycle {record.cycleNumber}</h3>
          <ServiceRecordBadge status={record.status} />
        </div>
        <span className="text-xs text-slate-500">Updated {formatDateTime(record.updatedAt)}</span>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
        {record.workSummary || "No work summary yet."}
      </p>
      <dl className="mt-3 grid gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500 sm:grid-cols-2">
        <div>
          <dt className="font-semibold uppercase tracking-wide text-slate-400">Started</dt>
          <dd>{record.startedBy.name} · {formatDateTime(record.startedAt)}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wide text-slate-400">Completed</dt>
          <dd>
            {record.completedBy
              ? `${record.completedBy.name} · ${formatDateTime(record.finalizedAt)}`
              : "Not finalized"}
          </dd>
        </div>
      </dl>
      <div className="mt-3 border-t border-slate-100 pt-2">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Replaced parts
        </p>
        {record.parts.length === 0
          ? <p className="text-xs text-slate-500">No replaced parts recorded.</p>
          : (
            <ul className="space-y-1.5">
              {record.parts.map((part) => (
                <li
                  key={part.id}
                  className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs ring-1 ring-inset ring-slate-200"
                >
                  <span className="font-medium text-slate-800">{part.partName}</span>
                  <span className="text-slate-500">· P/N {part.partNumber}</span>
                  <span className="block text-slate-500">
                    Serial {part.oldSerialNumber} → {part.newSerialNumber}
                  </span>
                </li>
              ))}
            </ul>
          )}
      </div>
    </Card>
  );
}
