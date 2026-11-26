import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { invalidateTokenVersionCache } from '../middlewares/auth.ts';
import { superadminCollectionKeySchema } from '../validators/lmsValidators.ts';

function normalizeDbRole(rawRole: unknown): 'admin' | 'program_manager' | 'tutor' | 'superadmin' | 'student' {
  const lower = String(rawRole || '').toLowerCase();
  if (lower.includes('super')) return 'superadmin';
  if (lower.includes('program')) return 'program_manager';
  if (lower.includes('tutor') || lower.includes('teacher')) return 'tutor';
  if (lower.includes('admin')) return 'admin';
  return 'student';
}

async function syncManagedUsersToAuthTable(usersList: any[]) {
  let defaultHash: string | null = null;

  for (const item of usersList) {
    const email = typeof item?.email === 'string' ? item.email.trim().toLowerCase() : '';
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    if (!email || !name) continue;

    const dbRole = normalizeDbRole(item.role);
    const isActive = item.status === 'Inactive' ? 0 : 1;
    const institutionId = Number(item.institutionId || 1);

    const [existing]: any = await pool.query(
      'SELECT id, is_active FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existing.length > 0) {
      const wasActive = Number(existing[0].is_active);
      await pool.query(
        'UPDATE users SET name = ?, role = ?, is_active = ?, institution_id = ? WHERE id = ?',
        [name, dbRole, isActive, institutionId, existing[0].id]
      );
      if (wasActive !== isActive) {
        invalidateTokenVersionCache(Number(existing[0].id));
      }
    } else {
      if (!defaultHash) {
        defaultHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
      }
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          email,
          defaultHash,
          dbRole,
          item.avatar || '/image/avatar-rina.png',
          item.phone || '',
          institutionId,
          isActive,
        ]
      );
    }
  }
}

export const superadminController = {
  getState: asyncHandler(async (req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      'SELECT collection_key, payload, version, updated_at FROM superadmin_collections'
    );
    const collections: Record<string, any> = {};
    const versions: Record<string, number> = {};

    for (const row of rows) {
      try {
        collections[row.collection_key] = JSON.parse(row.payload);
        versions[row.collection_key] = Number(row.version || 1);
      } catch {
        // Ignore corrupted JSON payload safely
      }
    }

    res.json({
      ...ApiResponse.ok(collections, 'Superadmin state retrieved successfully'),
      meta: { versions },
    });
  }),

  saveCollection: asyncHandler(async (req: Request, res: Response) => {
    const parsedKey = superadminCollectionKeySchema.safeParse(req.params.key);
    if (!parsedKey.success) {
      throw ApiError.badRequest(`Invalid collection key: '${req.params.key}'`);
    }

    const key = parsedKey.data;
    const { data, expectedVersion } = req.body;
    if (data === undefined) {
      throw ApiError.badRequest('Payload data is required');
    }

    const [existingRows]: any = await pool.query(
      'SELECT version FROM superadmin_collections WHERE collection_key = ? LIMIT 1',
      [key]
    );
    const currentVersion = existingRows.length > 0 ? Number(existingRows[0].version || 1) : 0;

    if (expectedVersion !== undefined && Number(expectedVersion) !== currentVersion) {
      throw ApiError.conflict('Collection was modified by another administrator. Please reload and retry.');
    }

    const nextVersion = currentVersion + 1;
    const actor = req.user?.name || 'Super Administrator';
    const serialized = JSON.stringify(data);

    await pool.query(
      `INSERT INTO superadmin_collections (collection_key, payload, version, updated_by)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), version = VALUES(version), updated_by = VALUES(updated_by)`,
      [key, serialized, nextVersion, actor]
    );

    if (key === 'users' && Array.isArray(data)) {
      await syncManagedUsersToAuthTable(data);
    }

    await auditService.record({
      userId: req.user?.id,
      userName: actor,
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'SUPERADMIN_STATE',
      details: `Persisted Superadmin collection '${key}' v${nextVersion} (${Buffer.byteLength(serialized, 'utf8')} bytes)`,
      institutionId: req.user?.institutionId || 1,
    });

    res.json(
      ApiResponse.ok(
        {
          key,
          version: nextVersion,
          updatedBy: actor,
          updatedAt: new Date().toISOString(),
        },
        `Collection '${key}' persisted to MySQL`
      )
    );
  }),

  getHealthMetrics: asyncHandler(async (req: Request, res: Response) => {
    const [usersCount]: any = await pool.query('SELECT COUNT(*) as total FROM users');
    const [programsCount]: any = await pool.query('SELECT COUNT(*) as total FROM programs');
    const [classesCount]: any = await pool.query('SELECT COUNT(*) as total FROM teacher_classes');
    const [submissionsCount]: any = await pool.query('SELECT COUNT(*) as total FROM student_submissions');
    const [feedbacksCount]: any = await pool.query('SELECT COUNT(*) as total FROM teacher_feedbacks');
    const [auditCount]: any = await pool.query('SELECT COUNT(*) as total FROM audit_logs');

    const mem = process.memoryUsage();
    res.json(
      ApiResponse.ok(
        {
          tables: {
            users: Number(usersCount[0]?.total || 0),
            programs: Number(programsCount[0]?.total || 0),
            teacherClasses: Number(classesCount[0]?.total || 0),
            studentSubmissions: Number(submissionsCount[0]?.total || 0),
            teacherFeedbacks: Number(feedbacksCount[0]?.total || 0),
            auditLogs: Number(auditCount[0]?.total || 0),
          },
          runtime: {
            uptimeSeconds: Math.round(process.uptime()),
            memoryRssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
            nodeVersion: process.version,
          },
        },
        'Superadmin system metrics retrieved'
      )
    );
  }),
};
