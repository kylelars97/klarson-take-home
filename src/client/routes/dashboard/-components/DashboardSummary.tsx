import {
  CheckCircle2,
  ClipboardList,
  type LucideIcon,
  Plane,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import type { DashboardDto } from "../../../../models/reporting.ts";
import { Card } from "../../../components/ui/Card.tsx";
import { cn } from "../../../libs/cn.ts";

interface DashboardSummaryProps {
  counts: DashboardDto["counts"];
}

interface CountCardProps {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone: "slate" | "green" | "red" | "amber" | "blue";
}

const countTones: Record<CountCardProps["tone"], string> = {
  slate: "bg-slate-100 text-slate-600",
  green: "bg-emerald-50 text-emerald-600",
  red: "bg-red-50 text-red-600",
  amber: "bg-amber-50 text-amber-600",
  blue: "bg-blue-50 text-blue-600",
};

export function DashboardSummary({ counts }: DashboardSummaryProps) {
  const cards: CountCardProps[] = [
    {
      label: "Active aircraft",
      value: counts.totalActiveAircraft,
      hint: "In the operating fleet",
      icon: Plane,
      tone: "slate",
    },
    {
      label: "Cleared to fly",
      value: counts.cleared,
      hint: "No grounding issues",
      icon: CheckCircle2,
      tone: "green",
    },
    {
      label: "Grounded",
      value: counts.grounded,
      hint: "High-severity issues",
      icon: TriangleAlert,
      tone: "red",
    },
    {
      label: "In maintenance",
      value: counts.maintenance,
      hint: "Repairs in progress",
      icon: Wrench,
      tone: "amber",
    },
    {
      label: "Unresolved issues",
      value: counts.unresolvedIssues,
      hint: "Reported, scheduled, or in progress",
      icon: ClipboardList,
      tone: "blue",
    },
  ];

  return (
    <section aria-label="Fleet summary">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => <CountCard key={card.label} {...card} />)}
      </div>
    </section>
  );
}

function CountCard({ label, value, hint, icon: Icon, tone }: CountCardProps) {
  return (
    <Card className="px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
        </div>
        <span className={cn("rounded-md p-2", countTones[tone])}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
    </Card>
  );
}
