import { useQuery } from "@tanstack/react-query";
import type { IssueFilters } from "../../../../models/issues.ts";
import type { PageQuery } from "../../../../models/pagination.ts";
import { api } from "../../../libs/api-client.ts";
import { queryKeys } from "../../../libs/query-keys.ts";

export function useIssuesQuery(filters: IssueFilters, page: PageQuery = {}) {
  return useQuery({
    queryKey: queryKeys.issueList(filters, page),
    queryFn: () => api.listIssues(filters, page),
  });
}
