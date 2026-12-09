import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'program_manager' | 'tutor' | 'superadmin' | 'student';
  institutionId?: number;
  tokenVersion?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface TokenVersionEntry {
  version: number;
  isActive: boolean;
  expiresAt: number;
}

const TOKEN_CACHE_TTL_MS = 15_000;
const MAX_TOKEN_CACHE_ENTRIES = 5000;
const tokenVersionCache = new Map<number, TokenVersionEntry>();

export function invalidateTokenVersionCache(userId: number) {
  tokenVersionCache.delete(userId);
}

export function clearTokenVersionCache() {
  const cleared = tokenVersionCache.size;
  tokenVersionCache.clear();
  return cleared;
}

async function verifyUserTokenVersion(decoded: AuthUser): Promise<AuthUser> {
  const now = Date.now();
  let entry = tokenVersionCache.get(decoded.id);

  if (!entry || entry.expiresAt <= now) {
    const [rows]: any = await pool.query(
      'SELECT token_version, is_active FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );
    if (rows.length === 0) {
      throw ApiError.unauthorized('Account no longer exists.');
    }
    entry = {
      version: Number(rows[0].token_version || 1),
      isActive: Boolean(rows[0].is_active),
      expiresAt: now + TOKEN_CACHE_TTL_MS,
    };
    if (tokenVersionCache.size >= MAX_TOKEN_CACHE_ENTRIES) {
      const oldestKey = tokenVersionCache.keys().next().value;
      if (oldestKey !== undefined) {
        tokenVersionCache.delete(oldestKey);
      }
    }
    tokenVersionCache.set(decoded.id, entry);
  }

  if (!entry.isActive) {
    throw ApiError.unauthorized('Account is deactivated.');
  }

  if (decoded.tokenVersion !== undefined && Number(decoded.tokenVersion) !== entry.version) {
    throw ApiError.unauthorized('Session has been revoked. Please log in again.');
  }

  return decoded;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('No authentication token provided. Please log in.'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    req.user = await verifyUserTokenVersion(decoded);
    next();
  } catch (err: any) {
    if (err instanceof ApiError) {
      return next(err);
    }
    if (err.name === 'TokenExpiredError') {
      return next(ApiError.unauthorized('Session has expired. Please log in again.'));
    }
    return next(ApiError.unauthorized('Invalid authentication token.'));
  }
}

// Optional Auth: if valid non-revoked token exists, attach req.user; otherwise proceed as guest
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
      req.user = await verifyUserTokenVersion(decoded);
    } catch {
      // Ignored for optional auth; guardRoles enforces auth when ENFORCE_RBAC or X-Enforce-RBAC is set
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
    const enforce =
      env.isProduction ||
      env.ENFORCE_RBAC ||
      req.headers['x-enforce-rbac'] === 'true' ||
      Boolean(req.user);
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
