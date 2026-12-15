import type { ReactNode } from "react";
import type { AircraftLifecycle, AircraftType, FlightStatus } from "../../../models/aircraft.ts";
import type { IssueStatus, Severity } from "../../../models/issues.ts";
import type { Role } from "../../../models/people.ts";
import type { ServiceRecordStatus } from "../../../models/service-records.ts";
import { cn } from "../../libs/cn.ts";
import {
  activeLabel,
  aircraftTypeLabels,
  flightStatusLabels,
  issueStatusLabels,
  lifecycleLabels,
  roleLabels,
  serviceRecordStatusLabels,
  severityLabels,
} from "../../libs/labels.ts";

type Tone = "slate" | "green" | "amber" | "red" | "blue" | "indigo";

const toneClasses: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap",
        toneClasses[tone],
      )}
    >
      {children}
    </span>
  );
}

const severityTones: Record<Severity, Tone> = {
  low: "slate",
  medium: "amber",
  high: "red",
};

const issueStatusTones: Record<IssueStatus, Tone> = {
  reported: "slate",
  scheduled: "amber",
  in_progress: "blue",
  resolved: "green",
  cancelled: "slate",
};

const flightTones: Record<FlightStatus, Tone> = {
  cleared_to_fly: "green",
  grounded: "red",
  maintenance: "amber",
};

const lifecycleTones: Record<AircraftLifecycle, Tone> = {
  active: "green",
  retired: "slate",
};

const serviceRecordTones: Record<ServiceRecordStatus, Tone> = {
  draft: "amber",
  final: "green",
};

const roleTones: Record<Role, Tone> = {
  pilot: "blue",
  mechanic: "amber",
  service_manager: "indigo",
};

export type StatusBadgeProps =
  | { kind: "severity"; value: Severity }
  | { kind: "issue-status"; value: IssueStatus }
  | { kind: "flight-status"; value: FlightStatus }
  | { kind: "lifecycle"; value: AircraftLifecycle }
  | { kind: "service-record"; value: ServiceRecordStatus }
  | { kind: "role"; value: Role }
  | { kind: "active"; value: boolean };

export function StatusBadge(props: StatusBadgeProps) {
  switch (props.kind) {
    case "severity":
      return <Badge tone={severityTones[props.value]}>{severityLabels[props.value]}</Badge>;
    case "issue-status":
      return <Badge tone={issueStatusTones[props.value]}>{issueStatusLabels[props.value]}</Badge>;
    case "flight-status":
      return <Badge tone={flightTones[props.value]}>{flightStatusLabels[props.value]}</Badge>;
    case "lifecycle":
      return <Badge tone={lifecycleTones[props.value]}>{lifecycleLabels[props.value]}</Badge>;
    case "service-record":
      return (
        <Badge tone={serviceRecordTones[props.value]}>
          {serviceRecordStatusLabels[props.value]}
        </Badge>
      );
    case "role":
      return <Badge tone={roleTones[props.value]}>{roleLabels[props.value]}</Badge>;
    case "active":
      return <Badge tone={props.value ? "green" : "slate"}>{activeLabel(props.value)}</Badge>;
  }
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <StatusBadge kind="severity" value={severity} />;
}

export function IssueStatusBadge({ status }: { status: IssueStatus }) {
  return <StatusBadge kind="issue-status" value={status} />;
}

export function FlightStatusBadge({ status }: { status: FlightStatus }) {
  return <StatusBadge kind="flight-status" value={status} />;
}

export function LifecycleBadge({ lifecycle }: { lifecycle: AircraftLifecycle }) {
  return <StatusBadge kind="lifecycle" value={lifecycle} />;
}

export function ServiceRecordBadge({ status }: { status: ServiceRecordStatus }) {
  return <StatusBadge kind="service-record" value={status} />;
}

export function RoleBadge({ role }: { role: Role }) {
  return <StatusBadge kind="role" value={role} />;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <StatusBadge kind="active" value={active} />;
}

export function AircraftTypeLabel({ type }: { type: AircraftType }) {
  return <span className="text-slate-700">{aircraftTypeLabels[type]}</span>;
}
