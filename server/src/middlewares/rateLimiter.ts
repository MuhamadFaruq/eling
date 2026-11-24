import rateLimit from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.ts';

// Standard API Rate Limiter: 100 requests per minute
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new ApiError(429, 'Too many requests from this IP, please try again in a minute.'));
  },
});

// Strict Limiter for sensitive endpoints (Login / Auth): 15 attempts per 15 minutes
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new ApiError(429, 'Too many login attempts. Please wait 15 minutes before trying again.'));
  },
});
