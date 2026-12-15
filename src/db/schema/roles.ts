import { pgRole } from "drizzle-orm/pg-core";

export const readonlyRole = pgRole("app_readonly").existing();
export const pilotRole = pgRole("app_pilot").existing();
export const mechanicRole = pgRole("app_mechanic").existing();
export const serviceManagerRole = pgRole("app_service_manager").existing();

export const readerRoles = [readonlyRole, pilotRole, mechanicRole, serviceManagerRole];
export const actingRoles = [pilotRole, mechanicRole, serviceManagerRole];
