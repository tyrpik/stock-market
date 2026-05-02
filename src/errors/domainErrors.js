/**
 * @module errors/domainErrors
 * @description Custom error classes mapped to HTTP status codes
 * by the central error handler.
 */

class DomainError extends Error {
  constructor(message, status) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
  }
}

class NotFoundError extends DomainError {
  constructor(message) { super(message, 404); }
}

class BadRequestError extends DomainError {
  constructor(message) { super(message, 400); }
}

module.exports = { DomainError, NotFoundError, BadRequestError };