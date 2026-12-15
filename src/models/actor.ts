import type { Role } from "./people.ts";

export const DEMO_PERSON_ID = "00000000-0000-4000-8000-000000000001";
export const ACTING_ROLE_COOKIE = "acting_role";

export interface ActorContext {
  personId: string;
  directoryRole: Role;
  actingRole: Role;
  active: boolean;
}
