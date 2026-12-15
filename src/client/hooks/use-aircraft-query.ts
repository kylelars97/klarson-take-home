import { useQuery } from "@tanstack/react-query";
import type { AircraftFilters } from "../../models/aircraft.ts";
import type { PageQuery } from "../../models/pagination.ts";
import { api } from "../libs/api-client.ts";
import { queryKeys } from "../libs/query-keys.ts";

export function useAircraftQuery(filters: AircraftFilters, page: PageQuery = {}) {
  return useQuery({
    queryKey: queryKeys.aircraftList(filters, page),
    queryFn: () => api.listAircraft(filters, page),
  });
}
