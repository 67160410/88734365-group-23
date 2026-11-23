const { ValidationError, AppError } = require('./domain/errors');

function errorHandler(err, _req, res, _next) {
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: { code: 'validation_failed', details: err.details } });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code } });
  }
  console.error(err);
  return res.status(500).json({ error: { code: 'internal_error' } });
}

module.exports = { errorHandler };
