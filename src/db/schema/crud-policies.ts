import { crudPolicy } from "drizzle-orm/neon";
import type { PgPolicy } from "drizzle-orm/pg-core";

export function crudPolicies(options: Parameters<typeof crudPolicy>[0]): PgPolicy[] {
  return crudPolicy(options).filter((policy): policy is PgPolicy => policy !== undefined);
}
