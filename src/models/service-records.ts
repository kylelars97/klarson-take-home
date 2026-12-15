import type { PersonReference } from "./people.ts";

export const SERVICE_RECORD_STATUSES = ["draft", "final"] as const;
export type ServiceRecordStatus = (typeof SERVICE_RECORD_STATUSES)[number];

export interface ReplacedPartDto {
  id: string;
  serviceRecordId: string;
  partName: string;
  partNumber: string;
  oldSerialNumber: string;
  newSerialNumber: string;
  createdAt: string;
}

export interface ServiceRecordDto {
  id: string;
  issueId: string;
  cycleNumber: number;
  status: ServiceRecordStatus;
  workSummary: string;
  startedBy: PersonReference;
  startedAt: string;
  completedBy: PersonReference | null;
  finalizedAt: string | null;
  updatedAt: string;
  parts: ReplacedPartDto[];
}

export interface UpdateServiceRecordInput {
  workSummary: string;
}

export interface CreatePartInput {
  partName: string;
  partNumber: string;
  oldSerialNumber: string;
  newSerialNumber: string;
}

export interface UpdatePartInput {
  partName?: string | undefined;
  partNumber?: string | undefined;
  oldSerialNumber?: string | undefined;
  newSerialNumber?: string | undefined;
}
