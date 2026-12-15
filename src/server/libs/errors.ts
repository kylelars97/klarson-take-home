export abstract class DomainError extends Error {
  readonly details: Record<string, string> | undefined;

  protected constructor(message: string, details?: Record<string, string>) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, details?: Record<string, string>) {
    super(message, details);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidTransitionError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class RetirementBlockedError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class UniqueConflictError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}
