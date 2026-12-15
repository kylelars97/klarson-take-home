import { sql } from "drizzle-orm";

export const actorId = sql`NULLIF(current_setting('app.actor_id', true), '')::uuid`;
