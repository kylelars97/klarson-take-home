import type {
  HTMLAttributes,
  MouseEvent,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "../../libs/cn.ts";

export function TableShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-lg border border-slate-200", className)}>
      {children}
    </div>
  );
}

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <table className={cn("w-full min-w-[44rem] border-collapse text-left text-sm", className)}>
      {children}
    </table>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
      {children}
    </thead>
  );
}

export function Th({ className, children, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th scope="col" className={cn("px-3 py-2.5 font-semibold", className)} {...rest}>
      {children}
    </th>
  );
}

export function Td({ className, children, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn("border-t border-slate-100 px-3 py-3 align-top text-slate-700", className)}
      {...rest}
    >
      {children}
    </td>
  );
}

export function TableRow({ className, children, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={cn("transition-colors hover:bg-slate-50/80", className)} {...rest}>
      {children}
    </tr>
  );
}

interface ClickableTableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  to?: string;
  onActivate?: () => void;
}

export function ClickableTableRow({
  to,
  onActivate,
  className,
  children,
  ...rest
}: ClickableTableRowProps) {
  const navigate = useNavigate();

  function handleClick(event: MouseEvent<HTMLTableRowElement>) {
    const target = event.target;
    if (target instanceof Element && target.closest("a, button, input, select, textarea, label")) {
      return;
    }
    if (onActivate) {
      onActivate();
    } else if (to) {
      navigate(to);
    }
  }

  return (
    <TableRow
      className={cn("cursor-pointer", className)}
      {...rest}
      onClick={handleClick}
    >
      {children}
    </TableRow>
  );
}
