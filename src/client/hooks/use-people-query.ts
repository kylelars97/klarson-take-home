import { useQuery } from "@tanstack/react-query";
import type { PageQuery } from "../../models/pagination.ts";
import type { PersonFilters } from "../../models/people.ts";
import { api } from "../libs/api-client.ts";
import { queryKeys } from "../libs/query-keys.ts";

interface PeopleQueryOptions {
  enabled?: boolean;
}

export function usePeopleQuery(
  filters: PersonFilters,
  page: PageQuery = {},
  options: PeopleQueryOptions = {},
) {
  return useQuery({
    queryKey: queryKeys.peopleList(filters, page),
    queryFn: () => api.listPeople(filters, page),
    enabled: options.enabled ?? true,
  });
}
