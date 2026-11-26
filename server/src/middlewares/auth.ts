import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'program_manager' | 'tutor' | 'superadmin' | 'student';
  institutionId?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('No authentication token provided. Please log in.');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    req.user = decoded;
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Session has expired. Please log in again.');
    }
    throw ApiError.unauthorized('Invalid authentication token.');
  }
}

// Optional Auth: if token exists, decode it; if not, proceed as guest
export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
      req.user = decoded;
    } catch {
      // Ignored for optional auth
    }
  }
  next();
}

export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required.');
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw ApiError.forbidden(`Role '${req.user.role}' is not authorized to access this resource.`);
    }
    next();
  };
}

/**
 * Enforces RBAC when ENFORCE_RBAC=true (production) or X-Enforce-RBAC: true header is sent.
 * Preserves local demo switcher UX when ENFORCE_RBAC=false and no enforcement header is sent.
 */
export function guardRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const enforce = env.ENFORCE_RBAC || req.headers['x-enforce-rbac'] === 'true';
    if (!enforce) {
      return next();
    }
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required.');
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw ApiError.forbidden(`Role '${req.user.role}' is not authorized to access this resource.`);
    }
    next();
  };
}
