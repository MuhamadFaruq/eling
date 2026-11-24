export class ApiError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public errors?: any[];

  constructor(statusCode: number, message: string, isOperational = true, errors?: any[], stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  static badRequest(msg: string, errors?: any[]) {
    return new ApiError(400, msg, true, errors);
  }

  static unauthorized(msg = 'Unauthorized access') {
    return new ApiError(401, msg, true);
  }

  static forbidden(msg = 'Forbidden: insufficient permissions') {
    return new ApiError(403, msg, true);
  }

  static notFound(msg = 'Resource not found') {
    return new ApiError(404, msg, true);
  }

  static conflict(msg: string) {
    return new ApiError(409, msg, true);
  }

  static unprocessable(msg: string, errors?: any[]) {
    return new ApiError(422, msg, true, errors);
  }

  static internal(msg = 'Internal server error') {
    return new ApiError(500, msg, false);
  }
}
