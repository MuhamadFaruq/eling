import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.ts';
import { logger } from '../utils/logger.ts';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  const errors = err.errors;

  // MySQL specific errors
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'Duplicate entry: A record with that unique key already exists.';
  } else if (err.code === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Database service temporarily unavailable.';
  }

  // Mask raw internal errors in production to prevent schema/SQL leakage
  if (env.isProduction && statusCode >= 500) {
    message = 'Internal Server Error';
  }

  // Log error
  if (statusCode >= 500) {
    logger.error(`[${req.method} ${req.originalUrl}] ${statusCode}:`, err.stack || err);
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
