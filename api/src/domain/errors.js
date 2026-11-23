class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

class AppError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

module.exports = { ValidationError, AppError };
