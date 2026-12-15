import type { ActorContext } from "../../../models/actor.ts";
import type { IssueDto, UpdateIssueInput } from "../../../models/issues.ts";
import type { PersonReference } from "../../../models/people.ts";
import { ForbiddenError } from "../../libs/errors.ts";

export function assertActive(actor: ActorContext): void {
  if (!actor.active) throw new ForbiddenError("Your account is inactive.");
}

export function assertServiceManager(actor: ActorContext): void {
  assertActive(actor);
  if (actor.actingRole !== "service_manager") {
    throw new ForbiddenError("Service manager permission is required.");
  }
}

export function assertRepairActor(actor: ActorContext): void {
  assertActive(actor);
  if (actor.actingRole !== "mechanic" && actor.actingRole !== "service_manager") {
    throw new ForbiddenError("Mechanic or service manager permission is required.");
  }
}

export function isAssigned(assignments: PersonReference[], personId: string): boolean {
  return assignments.some((person) => person.id === personId);
}

export function assertDraftEditor(actor: ActorContext, assignments: PersonReference[]): void {
  if (actor.actingRole === "service_manager") {
    assertActive(actor);
    return;
  }
  if (actor.actingRole !== "mechanic" || !isAssigned(assignments, actor.personId)) {
    throw new ForbiddenError("Only assigned mechanics may edit this draft.");
  }
}

export function assertIssueEditor(
  actor: ActorContext,
  issue: IssueDto,
  input: UpdateIssueInput,
): void {
  if (actor.actingRole === "service_manager") return;
  if (actor.actingRole !== "mechanic" || !isAssigned(issue.assignments, actor.personId)) {
    throw new ForbiddenError("Only service managers or assigned mechanics may edit this issue.");
  }
  const forbiddenFields = Object.keys(input).filter((field) => field !== "component");
  if (forbiddenFields.length > 0) {
    throw new ForbiddenError("Mechanics may only edit the component field.");
  }
}
