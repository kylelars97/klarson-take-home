import { inject, injectable } from "tsyringe";
import type { ActorContext } from "../../models/actor.ts";
import type { IssueDto } from "../../models/issues.ts";
import type {
  CreatePartInput,
  ReplacedPartDto,
  ServiceRecordDto,
  UpdatePartInput,
  UpdateServiceRecordInput,
} from "../../models/service-records.ts";
import { type PersistenceContext, UNIT_OF_WORK, type UnitOfWork } from "../libs/database.ts";
import { InvalidTransitionError, NotFoundError } from "../libs/errors.ts";
import { ISSUE_REPOSITORY, type IssueRepository } from "../repositories/issues.ts";
import {
  type PartChanges,
  SERVICE_RECORD_REPOSITORY,
  type ServiceRecordRepository,
} from "../repositories/service-records.ts";
import { assertActive, assertDraftEditor } from "./libs/authorization.ts";
import { requireText } from "./libs/input-validation.ts";

export const SERVICE_RECORD_SERVICE = Symbol("ServiceRecordService");

export interface ServiceRecordServiceContract {
  updateDraft(
    actor: ActorContext,
    issueId: string,
    input: UpdateServiceRecordInput,
  ): Promise<ServiceRecordDto>;
  addPart(actor: ActorContext, issueId: string, input: CreatePartInput): Promise<ReplacedPartDto>;
  updatePart(
    actor: ActorContext,
    issueId: string,
    partId: string,
    input: UpdatePartInput,
  ): Promise<ReplacedPartDto>;
  deletePart(actor: ActorContext, issueId: string, partId: string): Promise<void>;
}

@injectable()
export class ServiceRecordService implements ServiceRecordServiceContract {
  constructor(
    @inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
    @inject(SERVICE_RECORD_REPOSITORY) private readonly records: ServiceRecordRepository,
  ) {}

  updateDraft(
    actor: ActorContext,
    issueId: string,
    input: UpdateServiceRecordInput,
  ): Promise<ServiceRecordDto> {
    assertActive(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const issue = await this.findIssue(context, issueId);
      const draft = await this.findDraft(context, issueId);
      assertDraftEditor(actor, issue.assignments);
      const updated = await this.records.updateDraft(
        context,
        draft.id,
        requireText(input.workSummary, "Work summary"),
      );
      await this.issues.appendEvent(context, actor.personId, issueId, "service_record_updated", {
        serviceRecordId: draft.id,
      });
      return updated;
    });
  }

  addPart(actor: ActorContext, issueId: string, input: CreatePartInput): Promise<ReplacedPartDto> {
    assertActive(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const issue = await this.findIssue(context, issueId);
      const draft = await this.findDraft(context, issueId);
      assertDraftEditor(actor, issue.assignments);
      const part = await this.records.addPart(context, draft.id, {
        partName: requireText(input.partName, "Part name"),
        partNumber: requireText(input.partNumber, "Part number"),
        oldSerialNumber: requireText(input.oldSerialNumber, "Old serial number"),
        newSerialNumber: requireText(input.newSerialNumber, "New serial number"),
      });
      await this.issues.appendEvent(context, actor.personId, issueId, "part_added", {
        partId: part.id,
        partName: part.partName,
      });
      return part;
    });
  }

  updatePart(
    actor: ActorContext,
    issueId: string,
    partId: string,
    input: UpdatePartInput,
  ): Promise<ReplacedPartDto> {
    assertActive(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const issue = await this.findIssue(context, issueId);
      const located = await this.records.findPart(context, partId);
      if (!located || located.issueId !== issueId) {
        throw new NotFoundError("Replaced part was not found.");
      }
      assertEditablePart(actor, issue, located.recordStatus);
      const changes = mergePart(located.part, input);
      const part = await this.records.updatePart(context, partId, changes);
      await this.issues.appendEvent(context, actor.personId, issueId, "part_updated", {
        partId,
        changedFields: Object.keys(input),
      });
      return part;
    });
  }

  deletePart(actor: ActorContext, issueId: string, partId: string): Promise<void> {
    assertActive(actor);
    return this.unitOfWork.run(actor, async (context) => {
      const issue = await this.findIssue(context, issueId);
      const located = await this.records.findPart(context, partId);
      if (!located || located.issueId !== issueId) {
        throw new NotFoundError("Replaced part was not found.");
      }
      assertEditablePart(actor, issue, located.recordStatus);
      await this.records.deletePart(context, partId);
      await this.issues.appendEvent(context, actor.personId, issueId, "part_removed", {
        partId,
        partName: located.part.partName,
      });
    });
  }

  private async findIssue(context: PersistenceContext, id: string): Promise<IssueDto> {
    const issue = await this.issues.find(context, id);
    if (!issue) throw new NotFoundError("Issue was not found.");
    return issue;
  }

  private async findDraft(context: PersistenceContext, issueId: string): Promise<ServiceRecordDto> {
    const issue = await this.findIssue(context, issueId);
    if (issue.status !== "in_progress") {
      throw new InvalidTransitionError(
        "Draft records are editable only during an active repair.",
      );
    }
    const draft = await this.records.findDraft(context, issueId);
    if (!draft) throw new NotFoundError("Draft service record was not found.");
    return draft;
  }
}

function assertEditablePart(actor: ActorContext, issue: IssueDto, status: string): void {
  if (issue.status !== "in_progress" || status !== "draft") {
    throw new InvalidTransitionError("Finalized service records are immutable.");
  }
  assertDraftEditor(actor, issue.assignments);
}

function mergePart(current: ReplacedPartDto, input: UpdatePartInput): PartChanges {
  return {
    partName: requireText(input.partName ?? current.partName, "Part name"),
    partNumber: requireText(input.partNumber ?? current.partNumber, "Part number"),
    oldSerialNumber: requireText(
      input.oldSerialNumber ?? current.oldSerialNumber,
      "Old serial number",
    ),
    newSerialNumber: requireText(
      input.newSerialNumber ?? current.newSerialNumber,
      "New serial number",
    ),
  };
}
