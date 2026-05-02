/**
 * @module middleware/errorHandler
 * @description Express error-handling middleware that converts
 * domain errors into appropriate HTTP responses.
 */

const { DomainError } = require('../errors/domainErrors');

/**
 * Express error handler. Must have 4 parameters for Express to recognize it.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof DomainError) {
    return res.status(err.status).json({ error: err.message });
  }
  // body-parser and similar middleware set err.status / err.statusCode
  if (err.status || err.statusCode) {
    return res.status(err.status || err.statusCode).json({ error: err.message });
  }
  // Always log unexpected errors to stderr so they show in `docker compose logs`
  console.error('[UNHANDLED ERROR]', err);
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;