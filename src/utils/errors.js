/**
 * Custom error classes for the HR AI Assistant
 */

export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message, details = []) {
    super(message, 400);
    this.details = details;
    this.code = 'VALIDATION_ERROR';
  }
}

export class SecurityError extends AppError {
  constructor(message) {
    super(message, 403);
    this.code = 'SECURITY_ERROR';
  }
}

export class ParseError extends AppError {
  constructor(message, details = []) {
    super(message, 400);
    this.details = details;
    this.code = 'PARSE_FAILED';
  }
}

export class UnsupportedQueryError extends AppError {
  constructor(message, reason, availableFields) {
    super(message, 400);
    this.reason = reason;
    this.availableFields = availableFields;
    this.code = 'UNSUPPORTED_QUERY';
  }
}

export class LLMError extends AppError {
  constructor(message) {
    super(message, 502);
    this.code = 'LLM_ERROR';
  }
}
