import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { superadminCollectionKeySchema } from '../validators/lmsValidators.ts';

export const superadminController = {
  getState: asyncHandler(async (req: Request, res: Response) => {
    const [rows]: any = await pool.query('SELECT collection_key, payload, updated_at FROM superadmin_collections');
    const collections: Record<string, any> = {};

    for (const row of rows) {
      try {
        collections[row.collection_key] = JSON.parse(row.payload);
      } catch {
        // Ignore corrupted JSON payload safely
      }
    }

    res.json(ApiResponse.ok(collections, 'Superadmin state retrieved successfully'));
  }),

  saveCollection: asyncHandler(async (req: Request, res: Response) => {
    const parsedKey = superadminCollectionKeySchema.safeParse(req.params.key);
    if (!parsedKey.success) {
      throw ApiError.badRequest(`Invalid collection key: '${req.params.key}'`);
    }

    const key = parsedKey.data;
    const { data } = req.body;
    if (data === undefined) {
      throw ApiError.badRequest('Payload data is required');
    }

    const actor = req.user?.name || 'Super Administrator';
    const serialized = JSON.stringify(data);

    await pool.query(
      `INSERT INTO superadmin_collections (collection_key, payload, updated_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_by = VALUES(updated_by)`,
      [key, serialized, actor]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: actor,
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'SUPERADMIN_STATE',
      details: `Persisted Superadmin collection '${key}' (${Buffer.byteLength(serialized, 'utf8')} bytes)`,
    });

    res.json(
      ApiResponse.ok(
        {
          key,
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
