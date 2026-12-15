import { Hono } from "hono";
import type { Context } from "hono";
import type { ActorContext } from "../../../models/actor.ts";
import type { AppEnv } from "./middleware.ts";

export function createRouter(): Hono<AppEnv> {
  return new Hono<AppEnv>();
}

export function currentActor(context: Context<AppEnv>): ActorContext {
  return context.get("actor");
}
