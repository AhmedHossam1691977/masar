export class AppError extends Error {
  constructor(message, statusCode = 500, context = {}) {
    super(message);

    this.name = "AppError";
    this.statusCode = statusCode;
    this.context = context;
    this.isOperational = true;

    Error.captureStackTrace?.(this, this.constructor);
  }
}

export default AppError;
