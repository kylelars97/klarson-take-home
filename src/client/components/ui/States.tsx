import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Inbox, Loader2 } from "lucide-react";
import { cn } from "../../libs/cn.ts";
import { errorMessage } from "../../libs/api-client.ts";
import { Button } from "./Button.tsx";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
      <Loader2 className="size-6 animate-spin text-blue-600" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
  title = "Unable to load this view",
}: {
  error: unknown;
  onRetry?: (() => void) | undefined;
  title?: string | undefined;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-red-200 bg-red-50 px-6 py-12 text-center">
      <AlertCircle className="size-7 text-red-600" aria-hidden="true" />
      <div>
        <h2 className="text-sm font-semibold text-red-800">{title}</h2>
        <p className="mt-1 max-w-md text-sm text-red-700">{errorMessage(error)}</p>
      </div>
      {onRetry
        ? (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )
        : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string | undefined;
  action?: ReactNode | undefined;
  icon?: ReactNode | undefined;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
      <div className="rounded-full bg-white p-2 text-slate-400 ring-1 ring-slate-200">
        {icon ?? <Inbox className="size-5" aria-hidden="true" />}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {description ? <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const alertTones = {
  error: {
    wrapper: "border-red-200 bg-red-50 text-red-800",
    icon: <AlertCircle className="size-4 shrink-0 text-red-600" aria-hidden="true" />,
  },
  warning: {
    wrapper: "border-amber-200 bg-amber-50 text-amber-900",
    icon: <AlertTriangle className="size-4 shrink-0 text-amber-600" aria-hidden="true" />,
  },
  success: {
    wrapper: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />,
  },
  info: {
    wrapper: "border-blue-200 bg-blue-50 text-blue-800",
    icon: <AlertCircle className="size-4 shrink-0 text-blue-600" aria-hidden="true" />,
  },
} as const;

export function Alert({
  tone = "error",
  title,
  children,
  className,
}: {
  tone?: keyof typeof alertTones;
  title?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  const config = alertTones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-md border px-3 py-2 text-sm",
        config.wrapper,
        className,
      )}
    >
      {config.icon}
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={cn(title ? "mt-0.5" : undefined, "break-words")}>{children}</div>
      </div>
    </div>
  );
}
