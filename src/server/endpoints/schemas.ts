import { z, type ZodTypeAny } from "zod";
import { zValidator } from "@hono/zod-validator";
import { AIRCRAFT_LIFECYCLES, AIRCRAFT_TYPES, FLIGHT_STATUSES } from "../../models/aircraft.ts";
import { ISSUE_STATUSES, SEVERITIES } from "../../models/issues.ts";
import { ROLES } from "../../models/people.ts";
import { BadRequestHttpError } from "../libs/http-errors.ts";

const requiredText = z.string().trim().min(1).max(500);
const optionalText = z.string().trim().max(500);
const dateText = z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");
const uuid = z.string().uuid();
const role = z.enum(ROLES);
const aircraftType = z.enum(AIRCRAFT_TYPES);
const lifecycle = z.enum(AIRCRAFT_LIFECYCLES);
const flightStatus = z.enum(FLIGHT_STATUSES);
const severity = z.enum(SEVERITIES);
const issueStatus = z.enum(ISSUE_STATUSES);
const page = z.coerce.number().int().min(1).max(100_000);
const pageSize = z.coerce.number().int().min(1).max(100);

export const profileSchema = z.object({ actingRole: role }).strict();

export const aircraftCreateSchema = z.object({
  tailNumber: requiredText,
  type: aircraftType,
  make: requiredText,
  model: requiredText,
  year: z.number().int(),
}).strict();

export const aircraftUpdateSchema = z.object({
  tailNumber: requiredText.optional(),
  type: aircraftType.optional(),
  make: requiredText.optional(),
  model: requiredText.optional(),
  year: z.number().int().optional(),
  lifecycle: lifecycle.optional(),
}).strict();

export const dashboardQuerySchema = z.object({
  aircraftPage: page.optional(),
  aircraftPageSize: pageSize.optional(),
  triagePage: page.optional(),
  triagePageSize: pageSize.optional(),
});

export const aircraftQuerySchema = z.object({
  query: z.string().optional(),
  flightStatus: flightStatus.optional(),
  lifecycle: lifecycle.optional(),
  page: page.optional(),
  pageSize: pageSize.optional(),
});

export const issueCreateSchema = z.object({
  aircraftId: uuid,
  title: requiredText,
  description: requiredText,
  component: optionalText.nullable().optional(),
  severity,
  observedAt: dateText,
}).strict();

export const issueUpdateSchema = z.object({
  title: requiredText.optional(),
  description: requiredText.optional(),
  component: optionalText.nullable().optional(),
  severity: severity.optional(),
}).strict();

export const issueQuerySchema = z.object({
  query: z.string().trim().max(200).optional(),
  status: issueStatus.optional(),
  severity: severity.optional(),
  aircraftId: uuid.optional(),
  assigneeId: uuid.optional(),
  unscheduled: z.enum(["true", "false"]).optional(),
  page: page.optional(),
  pageSize: pageSize.optional(),
});

export const scheduleSchema = z.object({ start: dateText, end: dateText }).strict();
export const assignmentsSchema = z.object({ mechanicIds: z.array(uuid) }).strict();
export const cancelSchema = z.object({ reason: requiredText }).strict();
export const resolveSchema = z.object({ workSummary: requiredText }).strict();
export const profileRoleSchema = z.object({ actingRole: role }).strict();

export const peopleCreateSchema = z.object({ name: requiredText, role }).strict();
export const peopleUpdateSchema = z.object({
  name: requiredText.optional(),
  role: role.optional(),
  active: z.boolean().optional(),
}).strict();
export const peopleQuerySchema = z.object({
  query: z.string().trim().max(200).optional(),
  role: role.optional(),
  active: z.enum(["true", "false"]).optional(),
  page: page.optional(),
  pageSize: pageSize.optional(),
});

export const serviceRecordSchema = z.object({ workSummary: requiredText }).strict();
export const partCreateSchema = z.object({
  partName: requiredText,
  partNumber: requiredText,
  oldSerialNumber: requiredText,
  newSerialNumber: requiredText,
}).strict();
export const partUpdateSchema = partCreateSchema.partial().strict();
export const calendarQuerySchema = z.object({ from: dateText, to: dateText });

export const aircraftIdParams = z.object({ aircraftId: uuid });
export const issueIdParams = z.object({ issueId: uuid });
export const partParams = z.object({ issueId: uuid, partId: uuid });
export const personIdParams = z.object({ personId: uuid });

export function jsonValidator<T extends ZodTypeAny>(schema: T) {
  return zValidator("json", schema, (result) => {
    if (!result.success) {
      throw new BadRequestHttpError("Request body is invalid.", flattenIssues(result.error.issues));
    }
  });
}

export function queryValidator<T extends ZodTypeAny>(schema: T) {
  return zValidator("query", schema, (result) => {
    if (!result.success) {
      throw new BadRequestHttpError(
        "Query parameters are invalid.",
        flattenIssues(result.error.issues),
      );
    }
  });
}

export function paramValidator<T extends ZodTypeAny>(schema: T) {
  return zValidator("param", schema, (result) => {
    if (!result.success) {
      throw new BadRequestHttpError(
        "Path parameters are invalid.",
        flattenIssues(result.error.issues),
      );
    }
  });
}

function flattenIssues(issues: z.ZodIssue[]): Record<string, string> {
  const details: Record<string, string> = {};
  for (const issue of issues) {
    details[issue.path.join(".") || "body"] = issue.message;
  }
  return details;
}
