import type { ValidationError } from '../types';

/**
 * Base error for all Taxdoo SDK errors.
 */
export class TaxdooError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TaxdooError';
    Object.setPrototypeOf(this, TaxdooError.prototype);
  }
}

/**
 * Thrown when the API responds with a non-2xx HTTP status.
 */
export class TaxdooApiError extends TaxdooError {
  public readonly statusCode: number;
  public readonly responseBody: unknown;

  constructor(statusCode: number, responseBody: unknown) {
    const message = `Taxdoo API error: HTTP ${statusCode}`;
    super(message);
    this.name = 'TaxdooApiError';
    this.statusCode = statusCode;
    this.responseBody = responseBody;
    Object.setPrototypeOf(this, TaxdooApiError.prototype);
  }
}

/**
 * Thrown when the API returns validation errors in the response body.
 */
export class TaxdooValidationError extends TaxdooError {
  public readonly validationErrors: ValidationError[];

  constructor(errors: ValidationError[]) {
    const summary = errors.map((e) => `${e.field}: ${e.message}`).join('; ');
    super(`Taxdoo validation error: ${summary}`);
    this.name = 'TaxdooValidationError';
    this.validationErrors = errors;
    Object.setPrototypeOf(this, TaxdooValidationError.prototype);
  }
}

/**
 * Thrown when the rate limit is exceeded (HTTP 429).
 * Includes the number of seconds to wait before retrying.
 */
export class TaxdooRateLimitError extends TaxdooError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(`Taxdoo rate limit exceeded. Retry after ${retryAfterSeconds}s.`);
    this.name = 'TaxdooRateLimitError';
    this.retryAfterSeconds = retryAfterSeconds;
    Object.setPrototypeOf(this, TaxdooRateLimitError.prototype);
  }
}

/**
 * Thrown when the request times out.
 */
export class TaxdooTimeoutError extends TaxdooError {
  constructor(timeoutMs: number) {
    super(`Taxdoo request timed out after ${timeoutMs}ms.`);
    this.name = 'TaxdooTimeoutError';
    Object.setPrototypeOf(this, TaxdooTimeoutError.prototype);
  }
}
