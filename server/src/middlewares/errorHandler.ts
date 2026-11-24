import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.ts';
import { env } from '../config/env.ts';
import { logger } from '../utils/logger.ts';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors;

  // MySQL specific errors
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'Duplicate entry: A record with that unique key already exists.';
  } else if (err.code === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Database connection refused. Ensure MySQL service is running in XAMPP.';
  }

  // Log error
  if (statusCode >= 500) {
    logger.error(`[${req.method} ${req.originalUrl}] 500:`, err.stack || err);
  } else {
    logger.warn(`[${req.method} ${req.originalUrl}] ${statusCode}: ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: errors || undefined,
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
    stack: env.isProduction ? undefined : err.stack,
  });
}
