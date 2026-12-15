import { Compass } from "lucide-react";
import { LinkButton } from "./ui/LinkButton.tsx";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-lg border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
      <div className="rounded-full bg-slate-100 p-3 text-slate-500">
        <Compass className="size-7" aria-hidden="true" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">404</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">
          This page is off the flight plan
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          The screen you requested does not exist. Return to the operations dashboard to continue.
        </p>
      </div>
      <LinkButton to="/">Back to dashboard</LinkButton>
    </div>
  );
}
