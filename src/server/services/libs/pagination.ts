import type { PageQuery, PageRequest } from "../../../models/pagination.ts";

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

export function toPageRequest(query: PageQuery): PageRequest {
  return {
    page: Math.max(1, query.page ?? 1),
    pageSize: Math.min(MAX_PAGE_SIZE, Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE)),
  };
}
