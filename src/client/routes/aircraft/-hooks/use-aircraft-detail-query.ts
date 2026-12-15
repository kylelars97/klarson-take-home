import { useQuery } from "@tanstack/react-query";
import { api } from "../../../libs/api-client.ts";
import { queryKeys } from "../../../libs/query-keys.ts";

export function useAircraftDetailQuery(aircraftId: string) {
  return useQuery({
    queryKey: queryKeys.aircraftDetail(aircraftId),
    queryFn: () => api.getAircraftHistory(aircraftId),
    enabled: aircraftId.length > 0,
  });
}
