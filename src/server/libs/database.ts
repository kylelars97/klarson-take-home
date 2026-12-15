import { sql } from "drizzle-orm";
import { inject, injectable } from "tsyringe";
import type { Database, DbTransaction } from "../../db/client.ts";
import type { ActorContext } from "../../models/actor.ts";

export const DATABASE = Symbol("Database");
export const UNIT_OF_WORK = Symbol("UnitOfWork");

export interface PersistenceContext {
  readonly tx: DbTransaction;
}

export interface UnitOfWork {
  run<T>(actor: ActorContext, operation: (context: PersistenceContext) => Promise<T>): Promise<T>;
  runIdentity<T>(operation: (context: PersistenceContext) => Promise<T>): Promise<T>;
}

@injectable()
export class DrizzleUnitOfWork implements UnitOfWork {
  constructor(@inject(DATABASE) private readonly db: Database) {}

  run<T>(actor: ActorContext, operation: (context: PersistenceContext) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.actor_id', ${actor.personId}, true)`);
      await tx.execute(sql`SET LOCAL ROLE ${sql.identifier(databaseRole(actor))}`);
      return operation({ tx });
    });
  }

  runIdentity<T>(operation: (context: PersistenceContext) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL ROLE ${sql.identifier("app_readonly")}`);
      return operation({ tx });
    });
  }
}

function databaseRole(actor: ActorContext): string {
  if (!actor.active) return "app_readonly";
  if (actor.actingRole === "service_manager") return "app_service_manager";
  if (actor.actingRole === "mechanic") return "app_mechanic";
  return "app_pilot";
}
