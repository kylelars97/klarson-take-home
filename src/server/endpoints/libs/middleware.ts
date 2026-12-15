import type { Context } from "hono";
import { ACTING_ROLE_COOKIE, DEMO_PERSON_ID } from "../../../models/actor.ts";
import type { ActorContext } from "../../../models/actor.ts";
import type { ErrorCode } from "../../../models/api.ts";
import type { Logger } from "@std/log";
import type { UnitOfWork } from "../../libs/database.ts";
import type { PeopleRepository } from "../../repositories/people.ts";
import { UnauthorizedHttpError } from "../../libs/http-errors.ts";

export interface AppEnv {
  Variables: {
    actor: ActorContext;
    requestId: string;
  };
}

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string>;
  };
}

export function createRequestMiddleware(logger: Logger) {
  return async (context: Context<AppEnv>, next: () => Promise<void>): Promise<void> => {
    const requestId = crypto.randomUUID();
    context.set("requestId", requestId);
    const startedAt = performance.now();
    await next();
    logger.info("request.complete", {
      requestId,
      method: context.req.method,
      path: new URL(context.req.url).pathname,
      status: context.res.status,
      durationMs: Math.round(performance.now() - startedAt),
    });
  };
}

export function createActorMiddleware(
  unitOfWork: UnitOfWork,
  people: PeopleRepository,
) {
  return async (context: Context<AppEnv>, next: () => Promise<void>): Promise<void> => {
    const actingRole = readActingRole(context);
    const person = await unitOfWork.runIdentity((persistence) =>
      people.findById(persistence, DEMO_PERSON_ID)
    );
    if (!person) {
      throw new UnauthorizedHttpError("Demo user is unavailable.");
    }
    context.set("actor", {
      personId: person.id,
      directoryRole: person.role,
      actingRole,
      active: person.active,
    });
    await next();
  };
}

function readActingRole(context: Context<AppEnv>): ActorContext["actingRole"] {
  const value = getCookie(context, ACTING_ROLE_COOKIE);
  if (value === "pilot" || value === "mechanic" || value === "service_manager") return value;
  return "service_manager";
}

function getCookie(context: Context<AppEnv>, name: string): string | undefined {
  const header = context.req.header("cookie");
  if (!header) return undefined;
  for (const entry of header.split(";")) {
    const [key, ...parts] = entry.trim().split("=");
    if (key === name) return decodeURIComponent(parts.join("="));
  }
  return undefined;
}
