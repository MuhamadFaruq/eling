import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { env } from '../config/env.ts';
import { AuthUser } from './auth.ts';

const MAINTENANCE_CACHE_TTL_MS = 15_000;

let cachedMaintenanceMode: { enabled: boolean; expiresAt: number } | null = null;

export function invalidateMaintenanceModeCache() {
  cachedMaintenanceMode = null;
}

async function isMaintenanceModeEnabled(): Promise<boolean> {
  const now = Date.now();
  if (cachedMaintenanceMode && cachedMaintenanceMode.expiresAt > now) {
    return cachedMaintenanceMode.enabled;
  }

  try {
    const [rows]: any = await pool.query(
      "SELECT payload FROM superadmin_collections WHERE collection_key = 'generalSettings' LIMIT 1"
    );
    let enabled = false;
    if (rows.length > 0 && rows[0].payload) {
      const parsed = JSON.parse(rows[0].payload);
      enabled = Boolean(parsed?.policies?.maintenanceMode);
    }
    cachedMaintenanceMode = { enabled, expiresAt: now + MAINTENANCE_CACHE_TTL_MS };
    return enabled;
  } catch {
    return false;
  }
}

function isSuperadminRequest(req: Request): boolean {
  if (req.user?.role === 'superadmin') return true;
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], env.JWT_SECRET) as AuthUser;
    return decoded?.role === 'superadmin';
  } catch {
    return false;
  }
}

/**
 * Blocks non-superadmin portal API requests with 503 Service Unavailable
 * whenever Superadmin enables `generalSettings.policies.maintenanceMode`.
 */
export async function enforceMaintenanceMode(req: Request, res: Response, next: NextFunction) {
  const active = await isMaintenanceModeEnabled();
  if (!active || isSuperadminRequest(req)) {
    return next();
  }

  res.status(503).json({
    success: false,
    code: 'MAINTENANCE_MODE',
    message: 'Elingway is currently undergoing scheduled maintenance. Please try again shortly.',
    timestamp: new Date().toISOString(),
  });
}
