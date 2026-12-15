import { useQuery } from "@tanstack/react-query";
import { api } from "../../../libs/api-client.ts";
import { queryKeys } from "../../../libs/query-keys.ts";

export function useIssueDetailQuery(issueId: string) {
  return useQuery({
    queryKey: queryKeys.issueDetail(issueId),
    queryFn: () => api.getIssueDetail(issueId),
    enabled: issueId.length > 0,
  });
}
