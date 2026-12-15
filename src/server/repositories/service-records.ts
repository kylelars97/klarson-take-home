import type {
  CreatePartInput,
  ReplacedPartDto,
  ServiceRecordDto,
  ServiceRecordStatus,
} from "../../models/service-records.ts";
import type { PersistenceContext } from "../libs/database.ts";

export const SERVICE_RECORD_REPOSITORY = Symbol("ServiceRecordRepository");

export interface PartChanges {
  partName: string;
  partNumber: string;
  oldSerialNumber: string;
  newSerialNumber: string;
}

export interface PartWithContext {
  part: ReplacedPartDto;
  issueId: string;
  recordStatus: ServiceRecordStatus;
}

export interface ServiceRecordRepository {
  listByIssue(context: PersistenceContext, issueId: string): Promise<ServiceRecordDto[]>;
  listByIssues(context: PersistenceContext, issueIds: string[]): Promise<ServiceRecordDto[]>;
  findById(context: PersistenceContext, id: string): Promise<ServiceRecordDto | null>;
  findDraft(context: PersistenceContext, issueId: string): Promise<ServiceRecordDto | null>;
  createDraft(
    context: PersistenceContext,
    actorId: string,
    issueId: string,
  ): Promise<ServiceRecordDto>;
  updateDraft(
    context: PersistenceContext,
    id: string,
    workSummary: string,
  ): Promise<ServiceRecordDto>;
  finalize(
    context: PersistenceContext,
    id: string,
    actorId: string,
    workSummary: string,
  ): Promise<ServiceRecordDto>;
  addPart(
    context: PersistenceContext,
    recordId: string,
    input: CreatePartInput,
  ): Promise<ReplacedPartDto>;
  updatePart(
    context: PersistenceContext,
    partId: string,
    changes: PartChanges,
  ): Promise<ReplacedPartDto>;
  deletePart(context: PersistenceContext, partId: string): Promise<void>;
  findPart(context: PersistenceContext, partId: string): Promise<PartWithContext | null>;
}
