import { useQuery } from "@tanstack/react-query";
import type { DashboardQuery } from "../../../../models/reporting.ts";
import { api } from "../../../libs/api-client.ts";
import { queryKeys } from "../../../libs/query-keys.ts";

export function useDashboardQuery(query: DashboardQuery) {
  return useQuery({
    queryKey: queryKeys.dashboardView(query),
    queryFn: () => api.getDashboard(query),
  });
}
