import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "./query-keys.ts";

export function invalidateIssueData(queryClient: QueryClient, issueId: string): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.issueDetail(issueId) }),
    queryClient.invalidateQueries({ queryKey: ["issues", "list"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["aircraft"] }),
  ]).then(() => undefined);
}

export function invalidateAircraftData(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["aircraft"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["issues"] }),
  ]).then(() => undefined);
}

export function invalidatePeopleData(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["people"] }),
    queryClient.invalidateQueries({ queryKey: ["issues"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
  ]).then(() => undefined);
}
