import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Pagination } from "../../../models/pagination.ts";
import { Button } from "./Button.tsx";

interface TablePaginationProps {
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

export function TablePagination({ pagination, onPageChange }: TablePaginationProps) {
  if (pagination.total === 0) return null;
  const start = (pagination.page - 1) * pagination.pageSize + 1;
  const end = Math.min(pagination.total, pagination.page * pagination.pageSize);
  return (
    <nav
      aria-label="Table pagination"
      className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2 text-xs text-slate-500"
    >
      <span>
        Showing {start}–{end} of {pagination.total}
      </span>
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          icon={<ChevronLeft className="size-3.5" aria-hidden="true" />}
        >
          Previous
        </Button>
        <span className="px-2 font-medium text-slate-700">
          Page {pagination.page} of {Math.max(1, pagination.totalPages)}
        </span>
        <Button
          size="sm"
          variant="ghost"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
