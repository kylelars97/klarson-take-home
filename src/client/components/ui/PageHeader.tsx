import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string | undefined;
  eyebrow?: string | undefined;
  actions?: ReactNode | undefined;
  backLink?: ReactNode | undefined;
}

export function PageHeader({ title, description, eyebrow, actions, backLink }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backLink ? <div className="mb-2 text-sm">{backLink}</div> : null}
        {eyebrow
          ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
              {eyebrow}
            </p>
          )
          : null}
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description
          ? <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
          : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
