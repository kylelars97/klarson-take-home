import { useQuery } from "@tanstack/react-query";
import { api } from "../../../libs/api-client.ts";
import { queryKeys } from "../../../libs/query-keys.ts";

export function useCalendarQuery(from: string, to: string) {
  return useQuery({
    queryKey: queryKeys.calendar(from, to),
    queryFn: () => api.getCalendar({ from, to }),
  });
}
