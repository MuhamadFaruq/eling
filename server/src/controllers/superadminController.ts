import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { pool, withTransaction } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { superadminCollectionKeySchema } from '../validators/lmsValidators.ts';
import { invalidateTokenVersionCache } from '../middlewares/auth.ts';

function normalizeDbRole(role: string): 'admin' | 'program_manager' | 'tutor' | 'superadmin' | 'student' {
  const lower = String(role || '').toLowerCase();
  if (lower.includes('superadmin')) return 'superadmin';
  if (lower.includes('program')) return 'program_manager';
  if (lower.includes('admin')) return 'admin';
  if (lower.includes('tutor') || lower.includes('teacher') || lower.includes('educator')) return 'tutor';
  return 'student';
}

async function syncUsersCollectionToMySql(usersList: any[]) {
  const validEntries = usersList
    .filter((item) => typeof item?.email === 'string' && item.email.trim().includes('@'))
    .map((item) => ({
      email: item.email.trim().toLowerCase(),
      name: String(item.name || item.email.split('@')[0]).slice(0, 255),
      role: normalizeDbRole(item.role),
      isActive: String(item.status || 'Active').toLowerCase() === 'active' ? 1 : 0,
      institutionId: Number(item.institutionId || 1) || 1,
      avatar: item.avatar || null,
    }));

  if (validEntries.length === 0) return;

  await withTransaction(async (conn) => {
    const emails = Array.from(new Set(validEntries.map((u) => u.email)));
    const [existingRows]: any = await conn.query(
      'SELECT id, email, name, role, is_active, institution_id FROM users WHERE email IN (?)',
      [emails]
    );

    const existingByEmail = new Map<string, any>();
    for (const row of existingRows) {
      existingByEmail.set(String(row.email).toLowerCase(), row);
    }

    for (const entry of validEntries) {
      const existing = existingByEmail.get(entry.email);
      if (existing) {
        const changed =
          existing.name !== entry.name ||
          existing.role !== entry.role ||
          Number(existing.is_active) !== entry.isActive ||
          Number(existing.institution_id || 1) !== entry.institutionId;

        if (changed) {
          await conn.query(
            'UPDATE users SET name = ?, role = ?, is_active = ?, institution_id = ? WHERE id = ?',
            [entry.name, entry.role, entry.isActive, entry.institutionId, existing.id]
          );
          if (Number(existing.is_active) !== entry.isActive || existing.role !== entry.role) {
            invalidateTokenVersionCache(existing.id);
          }
        }
      } else {
        const tempPassHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
        await conn.query(
          `INSERT INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [entry.name, entry.email, tempPassHash, entry.role, entry.avatar, entry.institutionId, entry.isActive]
        );
      }
    }
  });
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

    res.json(ApiResponse.ok(collections, 'Superadmin state retrieved successfully', { versions }));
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

    const [existing]: any = await pool.query(
      'SELECT version FROM superadmin_collections WHERE collection_key = ? LIMIT 1',
      [key]
    );
    const currentVersion = existing.length > 0 ? Number(existing[0].version || 1) : 0;

    if (expectedVersion !== undefined && Number(expectedVersion) !== currentVersion) {
      throw ApiError.conflict(
        `Collection '${key}' was modified by another administrator (expected version ${expectedVersion}, current ${currentVersion}).`
      );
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
      await syncUsersCollectionToMySql(data);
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
