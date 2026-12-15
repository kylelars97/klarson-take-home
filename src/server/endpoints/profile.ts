import type { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { ACTING_ROLE_COOKIE } from "../../models/actor.ts";
import type { ProfileServiceContract } from "../services/profile.ts";
import type { AppEnv } from "./libs/middleware.ts";
import { createRouter, currentActor } from "./libs/router.ts";
import { jsonValidator, profileSchema } from "./schemas.ts";

export function createProfileRoutes(service: ProfileServiceContract): Hono<AppEnv> {
  const routes = createRouter();
  routes.get("/", async (context) => context.json(await service.getProfile(currentActor(context))));
  routes.patch("/", jsonValidator(profileSchema), async (context) => {
    const profile = await service.validateActingRole(
      currentActor(context),
      context.req.valid("json").actingRole,
    );
    setCookie(context, ACTING_ROLE_COOKIE, profile.actingRole, {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return context.json(profile);
  });
  return routes;
}
