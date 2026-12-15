import type { ErrorCode } from "../../models/api.ts";
import {
  DomainError,
  ForbiddenError as ForbiddenDomainError,
  InvalidTransitionError,
  isDomainError,
  NotFoundError as NotFoundDomainError,
  RetirementBlockedError,
  UniqueConflictError,
  ValidationError,
} from "./errors.ts";

export class HttpError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: Record<string, string> | undefined;

  constructor(status: number, code: ErrorCode, message: string, details?: Record<string, string>) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestHttpError extends HttpError {
  constructor(message: string, details?: Record<string, string>) {
    super(400, "VALIDATION_ERROR", message, details);
  }
}

export class UnauthorizedHttpError extends HttpError {
  constructor(message: string) {
    super(401, "UNAUTHENTICATED", message);
  }
}

export class ForbiddenHttpError extends HttpError {
  constructor(message: string) {
    super(403, "FORBIDDEN", message);
  }
}

export class NotFoundHttpError extends HttpError {
  constructor(message: string) {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictHttpError extends HttpError {
  constructor(code: ErrorCode, message: string) {
    super(409, code, message);
  }
}

export class InternalServerHttpError extends HttpError {
  constructor(message = "An unexpected error occurred.") {
    super(500, "INTERNAL_ERROR", message);
  }
}

export function translateError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (isDomainError(error)) return translateDomainError(error);
  if (hasPostgresCode(error, "23505")) {
    return new ConflictHttpError(
      "UNIQUE_CONFLICT",
      "A record with that unique value already exists.",
    );
  }
  return new InternalServerHttpError();
}

function translateDomainError(error: DomainError): HttpError {
  if (error instanceof ValidationError) {
    return new BadRequestHttpError(error.message, error.details);
  }
  if (error instanceof ForbiddenDomainError) return new ForbiddenHttpError(error.message);
  if (error instanceof NotFoundDomainError) return new NotFoundHttpError(error.message);
  if (error instanceof InvalidTransitionError) {
    return new ConflictHttpError("INVALID_TRANSITION", error.message);
  }
  if (error instanceof RetirementBlockedError) {
    return new ConflictHttpError("RETIREMENT_BLOCKED", error.message);
  }
  if (error instanceof UniqueConflictError) {
    return new ConflictHttpError("UNIQUE_CONFLICT", error.message);
  }
  return new InternalServerHttpError();
}

function hasPostgresCode(error: unknown, expected: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === expected;
}
