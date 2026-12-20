export class BaseError extends Error {
  constructor(message: string, readonly status: number, readonly code: string) {
    super(message);
  }
}
export class ValidationError extends BaseError {
  constructor(message: string) { super(message, 400, "validation"); }
}
export class ForbiddenError extends BaseError {
  constructor(message = "forbidden") { super(message, 403, "forbidden"); }
}
export class NotFoundError extends BaseError {
  constructor(what: string) { super(`${what} not found`, 404, "not-found"); }
}
export class ConflictError extends BaseError {
  constructor(message: string) { super(message, 409, "conflict"); }
}
