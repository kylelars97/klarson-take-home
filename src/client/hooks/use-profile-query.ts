import { useQuery } from "@tanstack/react-query";
import { api } from "../libs/api-client.ts";
import { queryKeys } from "../libs/query-keys.ts";

export function useProfileQuery() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: api.getProfile,
    retry: false,
  });
}
