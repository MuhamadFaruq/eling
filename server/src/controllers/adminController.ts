import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { pool, withTransaction } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { overviewService } from '../services/overviewService.ts';
import {
  learnerService,
  ensureMasterClass,
  syncClassEnrolledCount,
  generateTempPassword,
  generateUniqueLearnerId,
  loadInstitutionDirectory,
} from '../services/learnerService.ts';
import { classService } from '../services/classService.ts';
import { courseService } from '../services/courseService.ts';
import { announcementService } from '../services/announcementService.ts';
import { buildAnalyticsSummary, buildGradeReport, gradeReportToCsv } from '../services/gradeReportService.ts';
import { smfEarlyWarningService } from '../services/smfEarlyWarningService.ts';
import { reportCertificateService } from '../services/reportCertificateService.ts';
import { checkInstitutionSeatAndContract } from '../services/institutionService.ts';
import { invalidateTokenVersionCache } from '../middlewares/auth.ts';

function resolveInstitutionId(req: Request): number {
  if (req.user?.role === 'superadmin') {
    const raw =
      req.query?.institutionId ??
      req.body?.institutionId ??
      req.headers['x-institution-id'];
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return req.user?.institutionId || 1;
}

function parseScheduleStartHour(value: string): number | null {
  const match = String(value || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null;
  return hour;
}

function parseScheduleDurationMinutes(value: string): number | null {
  const matches = [...String(value || '').matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length < 2) return null;
  const startHour = Number(matches[0]?.[1] || 0);
  const startMin = Number(matches[0]?.[2] || 0);
  const endHour = Number(matches[1]?.[1] || 0);
  const endMin = Number(matches[1]?.[2] || 0);
  const duration = endHour * 60 + endMin - (startHour * 60 + startMin);
  if (!Number.isFinite(duration) || duration <= 0 || duration > 360) return null;
  return duration;
}

async function syncTutorsFromUsers(scopedInstitutionId?: number): Promise<void> {
  const userSql = scopedInstitutionId
    ? `SELECT id, name, email, avatar_url, phone, COALESCE(institution_id, 1) AS institution_id, is_active
       FROM users
       WHERE role IN ('tutor', 'teacher') AND COALESCE(institution_id, 1) = ?
       ORDER BY id ASC`
    : `SELECT id, name, email, avatar_url, phone, COALESCE(institution_id, 1) AS institution_id, is_active
       FROM users
       WHERE role IN ('tutor', 'teacher')
       ORDER BY id ASC`;
  const [userRows]: any = await pool.query(
    userSql,
    scopedInstitutionId ? [scopedInstitutionId] : []
  );
  if (!Array.isArray(userRows) || userRows.length === 0) return;

  const existingSql = scopedInstitutionId
    ? 'SELECT LOWER(email) AS email, COALESCE(institution_id, 1) AS institution_id, tutor_id FROM tutors WHERE COALESCE(institution_id, 1) = ?'
    : 'SELECT LOWER(email) AS email, COALESCE(institution_id, 1) AS institution_id, tutor_id FROM tutors';
  const [existingRows]: any = await pool.query(
    existingSql,
    scopedInstitutionId ? [scopedInstitutionId] : []
  );

  const existingKeys = new Set<string>();
  const existingTutorIds = new Set<string>();
  for (const r of existingRows) {
    existingKeys.add(`${Number(r.institution_id || 1)}:${String(r.email || '').toLowerCase()}`);
    if (r.tutor_id) existingTutorIds.add(String(r.tutor_id));
  }

  for (const u of userRows) {
    const email = String(u.email || '').trim().toLowerCase();
    const instId = Number(u.institution_id || 1) || 1;
    if (!email || existingKeys.has(`${instId}:${email}`)) continue;

    let tutorCode = `TUT-U${u.id}`;
    if (existingTutorIds.has(tutorCode)) {
      tutorCode = `TUT-U${u.id}-${instId}`;
    }
    existingTutorIds.add(tutorCode);
    existingKeys.add(`${instId}:${email}`);

    const status = Number(u.is_active) === 0 ? 'Inactive' : 'Active';
    await pool.query(
      `INSERT IGNORE INTO tutors (tutor_id, name, email, avatar, phone, specialization, assigned_classes, active_learners, rating, hours_taught, status, institution_id)
       VALUES (?, ?, ?, ?, ?, 'General English', 0, 0, 5.0, 0, ?, ?)`,
      [
        tutorCode,
        String(u.name || email.split('@')[0]).slice(0, 255),
        email,
        u.avatar_url || '/image/avatar-tutor-1.png',
        u.phone || null,
        status,
        instId,
      ]
    );
  }
}

export const adminController = {
  // --- 1. OVERVIEW & PROGRAMS ---
  getOverview: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const wantAll = req.query.scope === 'all' || req.query.allCampuses === 'true';
    const scopedInst = isSuperadmin && wantAll ? undefined : resolveInstitutionId(req);
    const data = await overviewService.getDashboardData(scopedInst);
    res.json(ApiResponse.ok(data, 'Dashboard overview retrieved successfully'));
  }),

  getCurrencies: asyncHandler(async (_req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      'SELECT id, code, label, symbol, step_value AS stepValue, is_active AS isActive FROM currencies WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
    );
    res.json(ApiResponse.ok(rows, 'Currencies retrieved'));
  }),

  getPrograms: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM programs WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    res.json(ApiResponse.ok(rows, 'Programs retrieved successfully'));
  }),

  createProgram: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const {
      code,
      name,
      period,
      learners,
      status,
      progress,
      tag,
      badgeBg,
      description,
      price,
      discountPrice,
      discountPercent,
      currency,
      billingCycle,
    } = req.body;
    const author = req.user?.name || 'Admin';
    const numericPrice = Math.max(0, Number(price ?? 0) || 0);
    const numericDiscountPrice =
      discountPrice !== undefined && discountPrice !== null && discountPrice !== ''
        ? Math.max(0, Number(discountPrice) || 0)
        : null;
    const numericDiscountPercent =
      discountPercent !== undefined && discountPercent !== null && discountPercent !== ''
        ? Math.max(0, Math.min(100, Number(discountPercent) || 0))
        : null;
    const [result]: any = await pool.query(
      `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description, price, discount_price, discount_percent, currency, billing_cycle, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code || 'NEW',
        name,
        period,
        learners || 0,
        status || 'Active',
        progress || 0,
        tag,
        badgeBg || 'emerald',
        description,
        numericPrice,
        numericDiscountPrice,
        numericDiscountPercent,
        currency || 'IDR',
        billingCycle || 'Per Program',
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'PROGRAMS',
      details: `Created program '${name}' (${code})`,
      userName: author,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: result.insertId,
          ...req.body,
          price: numericPrice,
          discountPrice: numericDiscountPrice,
          discountPercent: numericDiscountPercent,
          currency: currency || 'IDR',
          billingCycle: billingCycle || 'Per Program',
        },
        'Program created successfully'
      )
    );
  }),

  updateProgram: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const {
      code,
      name,
      period,
      learners,
      status,
      progress,
      tag,
      badgeBg,
      description,
      price,
      discountPrice,
      discountPercent,
      currency,
      billingCycle,
    } = req.body;
    const author = req.user?.name || 'Admin';

    const [existing]: any = await pool.query('SELECT * FROM programs WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (existing.length === 0) throw ApiError.notFound('Program not found');

    const hasPrice = price !== undefined && price !== null && price !== '';
    const hasDiscountPrice = discountPrice !== undefined;
    const hasDiscountPercent = discountPercent !== undefined;
    const nextPrice = hasPrice ? Math.max(0, Number(price) || 0) : null;
    const nextDiscountPrice = hasDiscountPrice
      ? discountPrice === null || discountPrice === ''
        ? null
        : Math.max(0, Number(discountPrice) || 0)
      : existing[0].discount_price;
    const nextDiscountPercent = hasDiscountPercent
      ? discountPercent === null || discountPercent === ''
        ? null
        : Math.max(0, Math.min(100, Number(discountPercent) || 0))
      : existing[0].discount_percent;

    await pool.query(
      `UPDATE programs SET code = COALESCE(?, code), name = COALESCE(?, name), period = COALESCE(?, period),
       learners = COALESCE(?, learners), status = COALESCE(?, status), progress = COALESCE(?, progress),
       tag = COALESCE(?, tag), badge_bg = COALESCE(?, badge_bg), description = COALESCE(?, description),
       price = COALESCE(?, price), discount_price = ?, discount_percent = ?,
       currency = COALESCE(?, currency), billing_cycle = COALESCE(?, billing_cycle)
       WHERE id = ? AND institution_id = ?`,
      [
        code ?? null,
        name ?? null,
        period ?? null,
        learners ?? null,
        status ?? null,
        progress ?? null,
        tag ?? null,
        badgeBg ?? null,
        description ?? null,
        nextPrice,
        nextDiscountPrice,
        nextDiscountPercent,
        currency ?? null,
        billingCycle ?? null,
        id,
        institutionId,
      ]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'PROGRAMS',
      details: `Updated program '${name || existing[0].name}' (${id})`,
      userName: author,
      institutionId,
    });

    res.json(ApiResponse.ok({ id, ...req.body }, 'Program updated successfully'));
  }),

  deleteProgram: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const author = req.user?.name || 'Admin';

    const [existing]: any = await pool.query('SELECT * FROM programs WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (existing.length === 0) throw ApiError.notFound('Program not found');

    const prog = existing[0];
    const progCode = String(prog.code || '').trim();
    const progName = String(prog.name || '').trim();

    // Guard: prevent deleting a program that still has active learners, classes, courses, or payments
    const [[learnerCnt], [classCnt], [courseCnt], [paymentCnt]]: any = await Promise.all([
      pool.query(
        'SELECT COUNT(*) AS cnt FROM learners WHERE COALESCE(institution_id, 1) = ? AND (LOWER(program) = LOWER(?) OR LOWER(program) = LOWER(?))',
        [institutionId, progName, progCode]
      ),
      pool.query(
        'SELECT COUNT(*) AS cnt FROM classes WHERE COALESCE(institution_id, 1) = ? AND (LOWER(program) = LOWER(?) OR LOWER(program) = LOWER(?))',
        [institutionId, progName, progCode]
      ),
      pool.query(
        'SELECT COUNT(*) AS cnt FROM courses WHERE COALESCE(institution_id, 1) = ? AND (LOWER(program) = LOWER(?) OR LOWER(program) = LOWER(?))',
        [institutionId, progName, progCode]
      ),
      pool.query(
        'SELECT COUNT(*) AS cnt FROM program_payments WHERE COALESCE(institution_id, 1) = ? AND (LOWER(program_code) = LOWER(?) OR LOWER(program_name) = LOWER(?))',
        [institutionId, progCode, progName]
      ),
    ]);
    const refParts: string[] = [];
    if (Number(learnerCnt[0]?.cnt || 0) > 0) refParts.push(`${learnerCnt[0].cnt} learner(s)`);
    if (Number(classCnt[0]?.cnt || 0) > 0) refParts.push(`${classCnt[0].cnt} class(es)`);
    if (Number(courseCnt[0]?.cnt || 0) > 0) refParts.push(`${courseCnt[0].cnt} course(s)`);
    if (Number(paymentCnt[0]?.cnt || 0) > 0) refParts.push(`${paymentCnt[0].cnt} payment(s)`);
    if (refParts.length > 0) {
      throw ApiError.conflict(
        `Cannot delete program '${progName}' because it is still referenced by ${refParts.join(', ')}. Mark it as Completed instead.`
      );
    }

    await pool.query('DELETE FROM programs WHERE id = ? AND institution_id = ?', [id, institutionId]);

    await auditService.record({
      action: 'DELETE',
      resource: 'PROGRAMS',
      details: `Deleted program '${existing[0].name}' (${id})`,
      userName: author,
      institutionId,
    });

    res.json(ApiResponse.ok({ id }, 'Program deleted successfully'));
  }),

  // --- 2. COURSES & CONTENT ---
  getCourses: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const courses = await courseService.getAllCourses(institutionId);
    res.json(ApiResponse.ok(courses, 'Courses retrieved successfully'));
  }),

  getCourseResources: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const resources = await courseService.getCourseResources(institutionId);
    res.json(ApiResponse.ok(resources, 'Course resources retrieved successfully'));
  }),

  createCourse: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const isSuperadmin = req.user?.role === 'superadmin';
    const safeStatus =
      !isSuperadmin && req.body.status === 'Published'
        ? 'Pending Approval'
        : req.body.status || 'Pending Approval';
    const course = await courseService.createCourse(
      { ...req.body, status: safeStatus },
      author,
      institutionId
    );
    res.status(201).json(
      ApiResponse.created(
        course,
        safeStatus === 'Published'
          ? 'Course created and published'
          : 'Course created and submitted for Superadmin approval'
      )
    );
  }),

  updateCourse: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const updated = await courseService.updateCourse(req.params.id, req.body, author, institutionId);
    res.json(ApiResponse.ok(updated, 'Course updated successfully'));
  }),

  updateCourseStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const isSuperadmin = req.user?.role === 'superadmin';
    if (!isSuperadmin && req.body.status === 'Published') {
      throw ApiError.forbidden(
        'Only Superadmin can approve and publish courses. Please submit with status "Pending Approval".'
      );
    }
    const updated = await courseService.updateCourseStatus(req.params.id, req.body.status, author, institutionId);
    res.json(ApiResponse.ok(updated, 'Course status updated successfully'));
  }),

  deleteCourse: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const deleted = await courseService.deleteCourse(req.params.id, author, institutionId);
    res.json(ApiResponse.ok(deleted, 'Course deleted successfully'));
  }),

  // --- 3. LEARNERS ---
  getLearnerCampusesSummary: asyncHandler(async (_req: Request, res: Response) => {
    const data = await learnerService.getCampusesSummary();
    res.json(ApiResponse.ok(data, 'Learner campus directory summary retrieved successfully'));
  }),

  getLearners: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const qInst = Number(req.query.institutionId);
    const scopedInst = isSuperadmin
      ? Number.isFinite(qInst) && qInst > 0
        ? qInst
        : undefined
      : resolveInstitutionId(req);
    const result = await learnerService.getLearners(req.query, scopedInst);
    res.json(ApiResponse.ok(result.learners, 'Learners retrieved successfully', result.meta));
  }),

  createLearner: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    await checkInstitutionSeatAndContract(institutionId, 1);
    const author = req.user?.name || 'Admin';
    const learner = await learnerService.createLearner(req.body, author, institutionId);
    res.status(201).json(ApiResponse.created(learner, 'Learner created successfully'));
  }),

  updateLearner: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    let institutionId = resolveInstitutionId(req);
    if (isSuperadmin && !req.query.institutionId && !req.body?.institutionId) {
      const [rows]: any = await pool.query(
        'SELECT COALESCE(institution_id, 1) AS institution_id FROM learners WHERE id = ? LIMIT 1',
        [req.params.id]
      );
      if (rows[0]) institutionId = Number(rows[0].institution_id || 1);
    }
    const author = req.user?.name || 'Admin';
    const updated = await learnerService.updateLearner(req.params.id, req.body, author, institutionId);
    res.json(ApiResponse.ok(updated, 'Learner updated successfully'));
  }),

  deleteLearner: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    let institutionId = resolveInstitutionId(req);
    if (isSuperadmin && !req.query.institutionId) {
      const [rows]: any = await pool.query(
        'SELECT COALESCE(institution_id, 1) AS institution_id FROM learners WHERE id = ? LIMIT 1',
        [req.params.id]
      );
      if (rows[0]) institutionId = Number(rows[0].institution_id || 1);
    }
    const author = req.user?.name || 'Admin';
    const result = await learnerService.deleteLearner(req.params.id, author, institutionId);
    res.json(ApiResponse.ok(result, 'Learner deleted successfully'));
  }),

  bulkAssignLearners: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { learnerIds, targetClass } = req.body;
    const author = req.user?.name || 'Admin';
    const result = await learnerService.bulkAssign(learnerIds, targetClass, author, institutionId);
    res.json(ApiResponse.ok(result, `Learners assigned to ${result.targetClass}`));
  }),

  bulkUpdateLearnerStatus: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const rawInst =
      req.query?.institutionId ?? req.body?.institutionId ?? req.headers['x-institution-id'];
    const parsedInst = Number(rawInst);
    const scopedInst = isSuperadmin
      ? Number.isFinite(parsedInst) && parsedInst > 0
        ? parsedInst
        : undefined
      : resolveInstitutionId(req);
    const { learnerIds, status } = req.body;
    const author = req.user?.name || 'Admin';
    const result = await learnerService.bulkUpdateStatus(learnerIds, status, author, scopedInst);
    res.json(
      ApiResponse.ok(result, `Updated status to ${result.status} for ${result.updatedCount} learner(s)`)
    );
  }),

  exportLearnersCsv: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const qInst = Number(req.query.institutionId);
    const scopedInst = isSuperadmin
      ? Number.isFinite(qInst) && qInst > 0
        ? qInst
        : undefined
      : resolveInstitutionId(req);
    const csvData = await learnerService.exportCsv(scopedInst);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="learners-export.csv"');
    res.send(csvData);
  }),

  // --- 4. TUTORS ---
  getTutors: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const qInst = Number(req.query.institutionId);
    const scopedInst = isSuperadmin
      ? Number.isFinite(qInst) && qInst > 0
        ? qInst
        : undefined
      : resolveInstitutionId(req);

    await syncTutorsFromUsers(scopedInst);

    const tutorSql = scopedInst
      ? 'SELECT * FROM tutors WHERE COALESCE(institution_id, 1) = ? ORDER BY id ASC LIMIT 300'
      : 'SELECT * FROM tutors ORDER BY institution_id ASC, id ASC LIMIT 300';
    const [rows]: any = await pool.query(tutorSql, scopedInst ? [scopedInst] : []);

    // Live class & learner metrics + institution labels
    const classSql = scopedInst
      ? 'SELECT tutor, enrolled, COALESCE(institution_id, 1) AS institution_id FROM classes WHERE COALESCE(institution_id, 1) = ?'
      : 'SELECT tutor, enrolled, COALESCE(institution_id, 1) AS institution_id FROM classes';
    const [classRows]: any = await pool.query(classSql, scopedInst ? [scopedInst] : []);

    const tcSql = scopedInst
      ? 'SELECT LOWER(tutor_email) AS tutor_email, enrolled_count, COALESCE(institution_id, 1) AS institution_id FROM teacher_classes WHERE COALESCE(institution_id, 1) = ?'
      : 'SELECT LOWER(tutor_email) AS tutor_email, enrolled_count, COALESCE(institution_id, 1) AS institution_id FROM teacher_classes';
    const [tcRows]: any = await pool.query(tcSql, scopedInst ? [scopedInst] : []);

    const instNames = new Map<number, string>();
    const [collRows]: any = await pool.query(
      "SELECT payload FROM superadmin_collections WHERE collection_key = 'institutions' LIMIT 1"
    );
    if (collRows.length > 0 && collRows[0].payload) {
      try {
        const parsed = JSON.parse(collRows[0].payload);
        if (Array.isArray(parsed)) {
          for (const inst of parsed) {
            const n = Number(String(inst?.id ?? '').replace(/\D/g, '')) || Number(inst?.id);
            if (Number.isFinite(n) && n > 0 && inst?.name) {
              instNames.set(n, String(inst.shortName || inst.name));
            }
          }
        }
      } catch {}
    }
    const [profileRows]: any = await pool.query(
      'SELECT institution_id, institution_name FROM institution_profile'
    );
    for (const p of profileRows) {
      const n = Number(p.institution_id || 0);
      if (n > 0 && !instNames.has(n) && p.institution_name) {
        instNames.set(n, String(p.institution_name));
      }
    }

    const classesByName = new Map<string, { classes: number; learners: number }>();
    for (const c of classRows) {
      const key = `${Number(c.institution_id || 1)}:${String(c.tutor || '').trim().toLowerCase()}`;
      const cur = classesByName.get(key) || { classes: 0, learners: 0 };
      cur.classes += 1;
      cur.learners += Number(c.enrolled || 0);
      classesByName.set(key, cur);
    }

    const tcByEmail = new Map<string, { classes: number; learners: number }>();
    for (const tc of tcRows) {
      const key = `${Number(tc.institution_id || 1)}:${String(tc.tutor_email || '').trim().toLowerCase()}`;
      const cur = tcByEmail.get(key) || { classes: 0, learners: 0 };
      cur.classes += 1;
      cur.learners += Number(tc.enrolled_count || 0);
      tcByEmail.set(key, cur);
    }

    const tutors = rows.map((t: any) => {
      const instId = Number(t.institution_id || 1) || 1;
      const byName = classesByName.get(`${instId}:${String(t.name || '').trim().toLowerCase()}`);
      const byEmail = tcByEmail.get(`${instId}:${String(t.email || '').trim().toLowerCase()}`);
      const liveClasses = Math.max(byName?.classes || 0, byEmail?.classes || 0);
      const liveLearners = Math.max(byName?.learners || 0, byEmail?.learners || 0);
      return {
        id: String(t.id),
        tutorId: t.tutor_id,
        name: t.name,
        email: t.email,
        avatar: t.avatar,
        phone: t.phone,
        specialization: t.specialization,
        assignedClasses: Math.max(Number(t.assigned_classes || 0), liveClasses),
        activeLearners: Math.max(Number(t.active_learners || 0), liveLearners),
        rating: Number(t.rating),
        hoursTaught: t.hours_taught,
        status: t.status,
        availability: String(t.availability || 'Mon–Fri, 09:00–17:00'),
        institutionId: instId,
        institutionName: instNames.get(instId) || `Institution #${instId}`,
      };
    });
    res.json(ApiResponse.ok(tutors, 'Tutors retrieved successfully'));
  }),

  createTutor: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const {
      tutorId,
      name,
      email,
      avatar,
      phone,
      specialization,
      availability,
      status,
      password,
    } = req.body;
    const author = req.user?.name || 'Admin';
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanSpec = String(specialization || 'General English').trim();
    const cleanAvail = String(availability || 'Mon–Fri, 09:00–17:00').trim();
    const cleanStatus: 'Active' | 'On Leave' | 'Inactive' =
      status === 'On Leave' || status === 'Inactive' ? status : 'Active';
    const cleanAvatar = String(avatar || '').trim() || '/image/avatar-tutor-1.png';

    const [dupUsers]: any = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [cleanEmail]
    );
    if (dupUsers.length > 0) {
      throw ApiError.conflict('An account with this email already exists.');
    }
    const [dupTutors]: any = await pool.query(
      'SELECT id FROM tutors WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [cleanEmail, institutionId]
    );
    if (dupTutors.length > 0) {
      throw ApiError.conflict('A tutor with this email already exists in this campus.');
    }

    const defaultSystemPassword =
      String(process.env.DEFAULT_LEARNER_PASSWORD || 'elingway123').trim() || 'elingway123';
    const tempPassword =
      typeof password === 'string' && password.trim().length >= 6
        ? password.trim()
        : defaultSystemPassword;
    const passwordHash = await bcrypt.hash(tempPassword, 12);
    const isActive = cleanStatus === 'Inactive' ? 0 : 1;

    const created = await withTransaction(async (conn) => {
      const [userRes]: any = await conn.query(
        `INSERT INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
         VALUES (?, ?, ?, 'tutor', ?, ?, ?, ?)`,
        [cleanName, cleanEmail, passwordHash, cleanAvatar, cleanPhone || null, institutionId, isActive]
      );
      const userId = Number(userRes.insertId);
      const resolvedTutorId = String(tutorId || '').trim() || `TUT-${userId}`;

      const [tutorRes]: any = await conn.query(
        `INSERT INTO tutors
          (tutor_id, name, email, avatar, phone, specialization, availability, assigned_classes, active_learners, rating, hours_taught, status, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 5.0, 0, ?, ?)`,
        [
          resolvedTutorId,
          cleanName,
          cleanEmail,
          cleanAvatar,
          cleanPhone || null,
          cleanSpec,
          cleanAvail,
          cleanStatus,
          institutionId,
        ]
      );
      return { id: Number(tutorRes.insertId), userId, tutorId: resolvedTutorId };
    });

    await auditService.record({
      action: 'CREATE',
      resource: 'TUTORS',
      details: `Created tutor ${cleanName} (${cleanEmail}) with login account`,
      userName: author,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: created.id,
          userId: created.userId,
          tutorId: created.tutorId,
          name: cleanName,
          email: cleanEmail,
          avatar: cleanAvatar,
          phone: cleanPhone,
          specialization: cleanSpec,
          availability: cleanAvail,
          status: cleanStatus,
          institutionId,
          tempPassword,
        },
        'Tutor created successfully'
      )
    );
  }),

  updateTutor: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const tutorId = Number(req.params.id);
    if (!Number.isFinite(tutorId) || tutorId < 1) {
      throw ApiError.badRequest('Invalid tutor ID');
    }

    const [existingRows]: any = await pool.query(
      isSuperadmin
        ? 'SELECT * FROM tutors WHERE id = ? LIMIT 1'
        : 'SELECT * FROM tutors WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      isSuperadmin ? [tutorId] : [tutorId, institutionId]
    );
    if (!existingRows.length) {
      throw ApiError.notFound('Tutor not found');
    }
    const existing = existingRows[0];
    const targetInstId = Number(existing.institution_id || 1);
    const prevEmail = String(existing.email || '').trim().toLowerCase();
    const prevName = String(existing.name || '').trim();

    const body = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      specialization?: string;
      availability?: string;
      status?: 'Active' | 'On Leave' | 'Inactive';
      avatar?: string;
    };

    const nextName = body.name !== undefined ? String(body.name).trim() : prevName;
    const nextEmail =
      body.email !== undefined ? String(body.email).trim().toLowerCase() : prevEmail;
    const nextPhone =
      body.phone !== undefined ? String(body.phone).trim() || null : existing.phone;
    const nextSpec =
      body.specialization !== undefined
        ? String(body.specialization).trim()
        : String(existing.specialization || 'General English');
    const nextAvail =
      body.availability !== undefined
        ? String(body.availability).trim() || 'Mon–Fri, 09:00–17:00'
        : String(existing.availability || 'Mon–Fri, 09:00–17:00');
    const nextStatus: 'Active' | 'On Leave' | 'Inactive' = body.status ?? existing.status;
    const nextAvatar =
      body.avatar !== undefined ? String(body.avatar).trim() || existing.avatar : existing.avatar;

    const emailChanged = nextEmail !== prevEmail;
    const nameChanged = nextName !== prevName;
    const nextActive = nextStatus === 'Inactive' ? 0 : 1;
    const shouldRevoke = emailChanged || nextActive === 0;

    if (emailChanged) {
      const [dupUsers]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [nextEmail]
      );
      if (dupUsers.length > 0) {
        throw ApiError.conflict('Another account already uses that email.');
      }
      const [dupTutors]: any = await pool.query(
        'SELECT id FROM tutors WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ? AND id <> ? LIMIT 1',
        [nextEmail, targetInstId, tutorId]
      );
      if (dupTutors.length > 0) {
        throw ApiError.conflict('Another tutor in this campus already uses that email.');
      }
    }

    const revokedUserIds: number[] = [];

    await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE tutors
         SET name = ?, email = ?, phone = ?, specialization = ?, availability = ?, status = ?, avatar = ?
         WHERE id = ? AND COALESCE(institution_id, 1) = ?`,
        [
          nextName,
          nextEmail,
          nextPhone,
          nextSpec,
          nextAvail,
          nextStatus,
          nextAvatar,
          tutorId,
          targetInstId,
        ]
      );

      if (prevEmail) {
        const [matchedUsers]: any = await conn.query(
          "SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ? AND role IN ('tutor', 'teacher')",
          [prevEmail, targetInstId]
        );
        if (matchedUsers.length > 0) {
          const userIds = matchedUsers.map((u: any) => Number(u.id));
          await conn.query(
            `UPDATE users
             SET name = ?, email = ?, phone = ?, avatar_url = ?, is_active = ?
             WHERE id IN (?)`,
            [nextName, nextEmail, nextPhone, nextAvatar, nextActive, userIds]
          );
          if (shouldRevoke) {
            await conn.query(
              'UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE id IN (?)',
              [userIds]
            );
            await conn.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [userIds]);
            revokedUserIds.push(...userIds);
          }
        }
      }

      if (nameChanged && prevName) {
        await conn.query(
          'UPDATE classes SET tutor = ? WHERE LOWER(TRIM(tutor)) = LOWER(?) AND COALESCE(institution_id, 1) = ?',
          [nextName, prevName, targetInstId]
        );
      }
    });

    for (const uid of revokedUserIds) {
      invalidateTokenVersionCache(uid);
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'TUTORS',
      details: `Updated tutor #${tutorId} (${nextEmail})`,
      userName: author,
      institutionId: targetInstId,
    });

    res.json(
      ApiResponse.ok(
        {
          id: String(tutorId),
          tutorId: existing.tutor_id,
          name: nextName,
          email: nextEmail,
          phone: nextPhone || '',
          specialization: nextSpec,
          availability: nextAvail,
          status: nextStatus,
          avatar: nextAvatar,
          institutionId: targetInstId,
          sessionRevoked: revokedUserIds.length > 0,
        },
        'Tutor updated successfully'
      )
    );
  }),

  resetTutorPassword: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const hasExplicitInst = Boolean(
      req.query?.institutionId ?? req.body?.institutionId ?? req.headers['x-institution-id']
    );
    let institutionId = resolveInstitutionId(req);
    const { email, mode, newPassword } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw ApiError.badRequest('Valid tutor email is required');
    }

    const defaultSystemResetPassword =
      String(process.env.DEFAULT_LEARNER_PASSWORD || 'elingway123').trim() || 'elingway123';
    const customPassword = typeof newPassword === 'string' ? newPassword.trim() : '';
    if (mode === 'custom' && customPassword.length < 6) {
      throw ApiError.badRequest('Custom password must be at least 6 characters.');
    }
    const tempPassword =
      mode === 'custom' || customPassword.length > 0 ? customPassword : defaultSystemResetPassword;
    const hash = await bcrypt.hash(tempPassword, 12);
    const actor = req.user?.name || 'Admin';

    const [existingUsers]: any = await pool.query(
      'SELECT id, role, COALESCE(institution_id, 1) AS institution_id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [cleanEmail]
    );

    if (isSuperadmin && !hasExplicitInst) {
      if (
        existingUsers.length > 0 &&
        ['tutor', 'teacher'].includes(String(existingUsers[0].role))
      ) {
        institutionId = Number(existingUsers[0].institution_id || 1) || 1;
      } else {
        const [tutorInst]: any = await pool.query(
          'SELECT COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE LOWER(email) = ? LIMIT 1',
          [cleanEmail]
        );
        if (tutorInst.length > 0) {
          institutionId = Number(tutorInst[0].institution_id || 1) || 1;
        }
      }
    }

    if (existingUsers.length > 0) {
      const targetUser = existingUsers[0];
      if (
        !['tutor', 'teacher'].includes(String(targetUser.role)) ||
        Number(targetUser.institution_id) !== institutionId
      ) {
        throw ApiError.forbidden(
          'You can only reset passwords for tutor accounts within the target institution.'
        );
      }
      await withTransaction(async (conn) => {
        await conn.query(
          `UPDATE users
           SET password_hash = ?, token_version = COALESCE(token_version, 0) + 1
           WHERE id = ? AND COALESCE(institution_id, 1) = ?`,
          [hash, targetUser.id, institutionId]
        );
        await conn.query('DELETE FROM refresh_tokens WHERE user_id = ?', [targetUser.id]);
        await conn.query(
          'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
          [targetUser.id]
        );
      });
      invalidateTokenVersionCache(Number(targetUser.id));
    } else {
      const [tutorRows]: any = await pool.query(
        'SELECT name, phone, avatar, status FROM tutors WHERE LOWER(email) = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
        [cleanEmail, institutionId]
      );
      if (tutorRows.length === 0) {
        throw ApiError.notFound('Tutor account not found in this institution.');
      }
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, avatar_url, phone, institution_id, is_active)
         VALUES (?, ?, ?, 'tutor', ?, ?, ?, ?)`,
        [
          String(tutorRows[0].name || cleanEmail.split('@')[0]),
          cleanEmail,
          hash,
          tutorRows[0].avatar || null,
          tutorRows[0].phone || null,
          institutionId,
          tutorRows[0].status === 'Inactive' ? 0 : 1,
        ]
      );
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'TUTORS',
      details: `Reset password for tutor ${cleanEmail}`,
      userName: actor,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        {
          email: cleanEmail,
          tempPassword,
          institutionId,
          mode: mode === 'custom' || customPassword.length > 0 ? 'custom' : 'default',
        },
        `Password reset for ${cleanEmail}`
      )
    );
  }),

  updateTutorStatus: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const { status } = req.body;
    const [existingRows]: any = await pool.query(
      isSuperadmin
        ? 'SELECT id, email, COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE id = ? LIMIT 1'
        : 'SELECT id, email, COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      isSuperadmin ? [req.params.id] : [req.params.id, institutionId]
    );
    if (!existingRows.length) {
      throw new ApiError(404, 'Tutor not found');
    }
    const targetInstId = Number(existingRows[0].institution_id || 1);
    const nextActive = status === 'Inactive' ? 0 : 1;
    const revokedUserIds: number[] = [];

    await withTransaction(async (conn) => {
      await conn.query(
        'UPDATE tutors SET status = ? WHERE id = ? AND COALESCE(institution_id, 1) = ?',
        [status, req.params.id, targetInstId]
      );
      if (existingRows[0].email) {
        const [matchedUsers]: any = await conn.query(
          "SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ? AND role IN ('tutor', 'teacher')",
          [existingRows[0].email, targetInstId]
        );
        if (matchedUsers.length > 0) {
          const userIds = matchedUsers.map((u: any) => Number(u.id));
          await conn.query('UPDATE users SET is_active = ? WHERE id IN (?)', [nextActive, userIds]);
          if (nextActive === 0) {
            await conn.query(
              'UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE id IN (?)',
              [userIds]
            );
            await conn.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [userIds]);
          }
          revokedUserIds.push(...userIds);
        }
      }
    });

    for (const uid of revokedUserIds) {
      invalidateTokenVersionCache(uid);
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'TUTORS',
      details: `Updated tutor ID ${req.params.id} status to ${status}`,
      userName: author,
      institutionId: targetInstId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, status }, 'Tutor status updated successfully'));
  }),

  deleteTutor: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const [existingRows]: any = await pool.query(
      isSuperadmin
        ? 'SELECT id, name, email, COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE id = ? LIMIT 1'
        : 'SELECT id, name, email, COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      isSuperadmin ? [req.params.id] : [req.params.id, institutionId]
    );
    if (!existingRows.length) {
      throw ApiError.notFound('Tutor not found');
    }
    const target = existingRows[0];
    const targetInstId = Number(target.institution_id || institutionId);
    const removedUserIds: number[] = [];
    let detachedClassesCount = 0;

    await withTransaction(async (conn) => {
      await conn.query('DELETE FROM tutors WHERE id = ? AND COALESCE(institution_id, 1) = ?', [
        target.id,
        targetInstId,
      ]);

      // Reset any classes & schedules assigned to this tutor back to Pending Superadmin Assignment
      const [clsRes]: any = await conn.query(
        `UPDATE classes
         SET tutor = 'Pending Superadmin Assignment'
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(TRIM(tutor)) = LOWER(TRIM(?))`,
        [targetInstId, target.name || '']
      );
      detachedClassesCount = Number(clsRes?.affectedRows || 0);

      if (target.email) {
        await conn.query(
          `UPDATE teacher_classes
           SET tutor_email = ''
           WHERE COALESCE(institution_id, 1) = ? AND LOWER(tutor_email) = LOWER(?)`,
          [targetInstId, target.email]
        );
        await conn.query(
          `UPDATE teaching_schedules
           SET tutor_email = ''
           WHERE COALESCE(institution_id, 1) = ? AND LOWER(tutor_email) = LOWER(?)`,
          [targetInstId, target.email]
        );

        const [matchedUsers]: any = await conn.query(
          "SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ? AND role IN ('tutor', 'teacher')",
          [target.email, targetInstId]
        );
        if (matchedUsers.length > 0) {
          const userIds = matchedUsers.map((u: any) => Number(u.id));
          await conn.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [userIds]);
          await conn.query('DELETE FROM password_reset_tokens WHERE user_id IN (?)', [userIds]);
          await conn.query('DELETE FROM announcement_reads WHERE user_id IN (?)', [userIds]);
          await conn.query('DELETE FROM users WHERE id IN (?)', [userIds]);
          removedUserIds.push(...userIds);
        }
      }
    });

    for (const uid of removedUserIds) {
      invalidateTokenVersionCache(uid);
    }

    await auditService.record({
      action: 'DELETE',
      resource: 'TUTORS',
      details: `Deleted tutor #${target.id} (${target.email || target.name})${
        detachedClassesCount > 0 ? ` — ${detachedClassesCount} class(es) reset to Pending Superadmin Assignment` : ''
      }`,
      userName: author,
      institutionId: targetInstId,
    });
    res.json(
      ApiResponse.ok(
        { id: String(target.id), deleted: true, detachedClassesCount },
        detachedClassesCount > 0
          ? `Tutor removed; ${detachedClassesCount} class(es) queued for Superadmin reassignment`
          : 'Tutor removed successfully'
      )
    );
  }),

  assignTutorToClass: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const fallbackInst = resolveInstitutionId(req);
    const tutorId = Number(req.params.id);
    const { classId, className, note } = req.body || {};
    const author = req.user?.name || 'Superadmin';

    if (!tutorId) {
      throw new ApiError(400, 'Invalid tutor ID');
    }

    const [tutorRows]: any = await pool.query(
      isSuperadmin
        ? 'SELECT id, name, avatar, COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE id = ? LIMIT 1'
        : 'SELECT id, name, avatar, COALESCE(institution_id, 1) AS institution_id FROM tutors WHERE id = ? AND institution_id = ? LIMIT 1',
      isSuperadmin ? [tutorId] : [tutorId, fallbackInst]
    );
    if (!tutorRows.length) {
      throw new ApiError(404, 'Tutor not found');
    }
    const tutor = tutorRows[0];
    const institutionId = Number(tutor.institution_id || fallbackInst);

    let targetClass: any = null;
    if (classId) {
      const [clsRows]: any = await pool.query(
        'SELECT id, name FROM classes WHERE id = ? AND institution_id = ? LIMIT 1',
        [Number(classId), institutionId]
      );
      targetClass = clsRows[0] || null;
    } else if (className) {
      const [clsRows]: any = await pool.query(
        'SELECT id, name FROM classes WHERE name LIKE ? AND institution_id = ? LIMIT 1',
        [`%${String(className).trim()}%`, institutionId]
      );
      targetClass = clsRows[0] || null;
    }

    if (!targetClass) {
      throw new ApiError(404, 'Target class not found');
    }

    await pool.query(
      'UPDATE classes SET tutor = ?, tutor_avatar = COALESCE(?, tutor_avatar) WHERE id = ? AND institution_id = ?',
      [tutor.name, tutor.avatar || null, targetClass.id, institutionId]
    );

    const [countRows]: any = await pool.query(
      'SELECT COUNT(*) AS cnt FROM classes WHERE tutor = ? AND institution_id = ?',
      [tutor.name, institutionId]
    );
    const assignedClasses = Number(countRows[0]?.cnt || 1);
    await pool.query(
      'UPDATE tutors SET assigned_classes = ? WHERE id = ? AND institution_id = ?',
      [assignedClasses, tutor.id, institutionId]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'TUTORS',
      details: `Assigned tutor ${tutor.name} to class ${targetClass.name}${note ? ` (Note: ${String(note).trim()})` : ''}`,
      userName: author,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        {
          tutorId: String(tutor.id),
          tutorName: tutor.name,
          classId: String(targetClass.id),
          className: targetClass.name,
          assignedClasses,
        },
        'Tutor assigned to class successfully'
      )
    );
  }),

  // --- 5. CLASSES & SCHEDULING ---
  getClasses: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const wantAll = req.query.scope === 'all' || req.query.allCampuses === 'true';
    const scopedInst = isSuperadmin && wantAll ? undefined : resolveInstitutionId(req);
    const classes = await classService.getAllClasses(scopedInst);
    res.json(ApiResponse.ok(classes, 'Classes retrieved successfully'));
  }),

  getClassSchedulingOptions: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    await syncTutorsFromUsers(institutionId);

    const [programRows]: any = await pool.query(
      'SELECT name FROM programs WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const [tutorRows]: any = await pool.query(
      'SELECT name FROM tutors WHERE institution_id = ? ORDER BY id ASC LIMIT 300',
      [institutionId]
    );
    const [classRows]: any = await pool.query(
      'SELECT schedule_time, room, skill_focus FROM classes WHERE institution_id = ? ORDER BY id DESC LIMIT 500',
      [institutionId]
    );
    const [unitRows]: any = await pool.query(
      'SELECT skill_focus FROM units WHERE institution_id = ? ORDER BY id DESC LIMIT 500',
      [institutionId]
    );

    // Always include full baseline scheduling options, then merge any custom DB values
    const startHoursSet = new Set<number>([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    const durationsSet = new Set<number>([45, 60, 90, 120]);
    const roomsSet = new Set<string>();
    const skillsSet = new Set<string>([
      'Listening',
      'Reading',
      'Speaking',
      'Writing',
      'Vocabulary',
      'Grammar',
    ]);

    for (const row of classRows) {
      const startHour = parseScheduleStartHour(String(row.schedule_time || ''));
      if (startHour !== null) startHoursSet.add(startHour);
      const duration = parseScheduleDurationMinutes(String(row.schedule_time || ''));
      if (duration !== null) durationsSet.add(duration);
      const room = String(row.room || '').trim();
      if (room) roomsSet.add(room);
      const skill = String(row.skill_focus || '').trim();
      if (skill) skillsSet.add(skill);
    }

    for (const row of unitRows) {
      const skill = String(row.skill_focus || '').trim();
      if (skill) skillsSet.add(skill);
    }

    if (roomsSet.size === 0) ['Elingway Live Room A'].forEach((r) => roomsSet.add(r));

    const programs = Array.from(
      new Set(programRows.map((r: any) => String(r.name || '').trim()).filter(Boolean))
    );
    const tutors = Array.from(
      new Set(tutorRows.map((r: any) => String(r.name || '').trim()).filter(Boolean))
    );

    res.json(
      ApiResponse.ok(
        {
          programs,
          tutors,
          startHours: Array.from(startHoursSet).sort((a, b) => a - b),
          durations: Array.from(durationsSet).sort((a, b) => a - b),
          skills: Array.from(skillsSet).sort((a, b) => a.localeCompare(b)),
          rooms: Array.from(roomsSet).sort((a, b) => a.localeCompare(b)),
        },
        'Class scheduling options retrieved'
      )
    );
  }),

  createClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const isSuperadmin = req.user?.role === 'superadmin';
    const payload = {
      ...req.body,
      // Teacher/Tutor hanya ditentukan oleh Superadmin
      tutor: isSuperadmin
        ? req.body.tutor || 'Pending Superadmin Assignment'
        : 'Pending Superadmin Assignment',
    };
    const cls = await classService.createClass(payload, author, institutionId);
    res.status(201).json(ApiResponse.created(cls, 'Class scheduled successfully'));
  }),

  updateClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const isSuperadmin = req.user?.role === 'superadmin';
    const updated = await classService.updateClass(
      req.params.id,
      req.body,
      author,
      institutionId,
      isSuperadmin
    );
    res.json(ApiResponse.ok(updated, 'Class updated successfully'));
  }),

  updateClassStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const updated = await classService.updateClassStatus(req.params.id, req.body.status, author, institutionId);
    res.json(ApiResponse.ok(updated, 'Class status updated successfully'));
  }),

  deleteClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const result = await classService.deleteClass(req.params.id, author, institutionId);
    res.json(ApiResponse.ok(result, 'Class deleted successfully'));
  }),

  getRecurringRules: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM recurring_class_rules WHERE institution_id = ? ORDER BY id DESC LIMIT 100',
      [institutionId]
    );
    const mapped = rows.map((r: any) => ({
      id: String(r.id),
      className: r.class_name,
      program: r.program,
      tutor: r.tutor,
      pattern: r.pattern,
      timeRange: r.time_range,
      active: Boolean(r.active),
    }));
    res.json(ApiResponse.ok(mapped, 'Recurring class rules retrieved'));
  }),

  createRecurringRule: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const isSuperadmin = req.user?.role === 'superadmin';
    const className = String(req.body.className || '').trim();
    const program = String(req.body.program || '').trim();
    const pattern = String(req.body.pattern || '').trim();
    const timeRange = String(req.body.timeRange || '').trim();
    if (!className) {
      throw ApiError.badRequest('Class name is required for recurring rule');
    }
    const tutor = isSuperadmin
      ? String(req.body.tutor || '').trim() || 'Pending Superadmin Assignment'
      : 'Pending Superadmin Assignment';
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO recurring_class_rules (institution_id, class_name, program, tutor, pattern, time_range, active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [institutionId, className, program, tutor, pattern, timeRange]
    );
    await auditService.record({
      action: 'CREATE',
      resource: 'RECURRING_RULES',
      details: `Created recurring rule for '${className}' (${pattern})`,
      userName: author,
      institutionId,
    });
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          className,
          program,
          tutor,
          pattern,
          timeRange,
          active: true,
        },
        'Recurring class rule created'
      )
    );
  }),

  toggleRecurringRule: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const [upd]: any = await pool.query(
      'UPDATE recurring_class_rules SET active = NOT active WHERE id = ? AND institution_id = ?',
      [id, institutionId]
    );
    if (!upd.affectedRows) {
      throw ApiError.notFound('Recurring class rule not found');
    }
    const [rows]: any = await pool.query(
      'SELECT id, active FROM recurring_class_rules WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    res.json(
      ApiResponse.ok(
        { id: String(id), active: rows.length > 0 ? Boolean(rows[0].active) : false },
        'Recurring rule toggled'
      )
    );
  }),

  // --- 6. ASSESSMENTS ---
  getAssessmentWorkspace: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);

    const [qRows]: any = await pool.query(
      `SELECT q.id, q.prompt, q.question_type, q.skill_category, q.difficulty, s.program_code, s.title AS section_title
       FROM assessment_questions q
       LEFT JOIN assessment_sections s ON s.id = q.section_id
       WHERE q.institution_id = ?
       ORDER BY q.id DESC LIMIT 50`,
      [institutionId]
    );

    const [subRows]: any = await pool.query(
      `SELECT id, student_name, student_avatar, student_id_code, class_code, task_title, task_type, group_name, direct_answer, file_attachment, file_id, ai_feedback_draft, current_score, max_score, status, notes, graded_by, submitted_at_label, created_at
       FROM student_submissions
       WHERE COALESCE(institution_id, 1) = ?
       ORDER BY FIELD(status, 'Pending', 'Needs Revision', 'Graded'), id DESC LIMIT 30`,
      [institutionId]
    );

    const [rubricRows]: any = await pool.query(
      `SELECT id, title, skill_category, cefr_level, criteria_json, max_score, is_active, created_at
       FROM assessment_rubrics
       WHERE institution_id = ?
       ORDER BY is_default DESC, id ASC LIMIT 50`,
      [institutionId]
    );

    const [trendSubRows]: any = await pool.query(
      `SELECT current_score AS score, created_at AS dt
       FROM student_submissions
       WHERE institution_id = ? AND current_score IS NOT NULL AND created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)`,
      [institutionId]
    );
    const [trendExamRows]: any = await pool.query(
      `SELECT total_score AS score, updated_at AS dt
       FROM student_exam_drafts
       WHERE institution_id = ? AND status IN ('submitted', 'graded') AND total_score IS NOT NULL AND updated_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)`,
      [institutionId]
    );

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const trendBuckets: { key: string; month: string; sum: number; count: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      trendBuckets.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        month: monthNames[d.getMonth()],
        sum: 0,
        count: 0,
      });
    }
    const bucketMap = new Map(trendBuckets.map((b) => [b.key, b]));
    for (const r of [...trendSubRows, ...trendExamRows]) {
      const dt = new Date(r.dt);
      if (Number.isNaN(dt.getTime())) continue;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.sum += Number(r.score || 0);
        bucket.count += 1;
      }
    }

    const initialsOf = (name: string) =>
      String(name || 'L')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'L';

    const bgPalette = ['bg-blue-100 text-blue-700', 'bg-emerald-100 text-emerald-700', 'bg-purple-100 text-purple-700', 'bg-amber-100 text-amber-700'];

    res.json(
      ApiResponse.ok(
        {
          questionBank: qRows.map((q: any) => ({
            id: String(q.id),
            prompt: q.prompt,
            type: q.skill_category || q.question_type || 'Grammar',
            program: q.section_title ? `${q.program_code || 'SHINE'} • ${q.section_title}` : q.program_code || 'SHINE',
            difficulty: q.difficulty || 'Intermediate',
          })),
          recentSubmissions: subRows.map((s: any, idx: number) => ({
            id: String(s.id),
            learnerName: s.student_name,
            avatar: s.student_avatar || undefined,
            initials: initialsOf(s.student_name),
            initialsBg: bgPalette[idx % bgPalette.length],
            studentIdCode: s.student_id_code || '',
            assessmentTitle: s.task_title,
            taskType: s.task_type || 'Individual Assignment',
            classCode: s.class_code || '',
            groupName: s.group_name || '',
            directAnswer: s.direct_answer || '',
            fileAttachment: s.file_attachment || '',
            fileId: s.file_id || '',
            aiFeedbackDraft: s.ai_feedback_draft || '',
            timeAgo: s.submitted_at_label || (s.created_at ? new Date(s.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recent'),
            score: s.current_score !== null && s.current_score !== undefined ? Number(s.current_score) : null,
            maxScore: Number(s.max_score || 100),
            status: (s.status as 'Pending' | 'Graded' | 'Needs Revision') || 'Pending',
            notes: s.notes || '',
            gradedBy: s.graded_by || '',
          })),
          rubrics: rubricRows.map((r: any) => {
            let criteriaCount = 0;
            try {
              const parsed = JSON.parse(r.criteria_json || '[]');
              if (Array.isArray(parsed)) criteriaCount = parsed.length;
            } catch { }
            return {
              id: String(r.id),
              title: r.title,
              skill: `${r.skill_category || 'Writing'} (${r.cefr_level || 'B1-B2'})`,
              criteriaCount,
              maxPoints: Number(r.max_score || 100),
              lastUpdated: r.created_at ? new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Active',
            };
          }),
          scoreTrend: trendBuckets.map((b) => ({
            month: b.month,
            score: b.count > 0 ? Math.round(b.sum / b.count) : 0,
          })),
        },
        'Assessment workspace data retrieved'
      )
    );
  }),

  getAssessments: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM assessments WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const assessments = rows.map((a: any) => ({
      id: String(a.id),
      title: a.title,
      type: a.type,
      program: a.program,
      className: a.class_name,
      dueDate: a.due_date,
      submissions: a.submissions,
      totalSubmissions: a.total_submissions,
      avgScore: a.avg_score,
      status: a.status,
    }));
    res.json(ApiResponse.ok(assessments, 'Assessments retrieved successfully'));
  }),

  createAssessment: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const title = String(req.body.title || '').trim();
    const type = String(req.body.type || 'Quiz').trim() || 'Quiz';
    const program = String(req.body.program || '').trim() || 'General English';
    const className = String(req.body.className || '').trim() || '-';
    const dueDate = String(req.body.dueDate || '').trim() || new Date().toISOString().slice(0, 10);
    const totalSubmissions = Math.max(1, Number(req.body.totalSubmissions || 20) || 20);
    const status = String(req.body.status || 'Scheduled').trim() || 'Scheduled';
    const allowedStatuses = new Set(['Active', 'Scheduled', 'Draft', 'Closed']);

    if (!title) {
      throw ApiError.badRequest('Assessment title is required');
    }
    if (!allowedStatuses.has(status)) {
      throw ApiError.badRequest(
        `Invalid assessment status "${status}". Allowed: Active, Scheduled, Draft, Closed.`
      );
    }

    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO assessments (title, type, program, class_name, due_date, submissions, total_submissions, avg_score, status, institution_id)
       VALUES (?, ?, ?, ?, ?, 0, ?, NULL, ?, ?)`,
      [title, type, program, className, dueDate, totalSubmissions, status, institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'ASSESSMENTS',
      details: `Created assessment: ${title} (${type})`,
      userName: author,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          type,
          program,
          className,
          dueDate,
          totalSubmissions,
          status,
        },
        'Assessment created successfully'
      )
    );
  }),

  updateAssessmentStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const status = String(req.body.status || '').trim();
    const dueDate = req.body.dueDate !== undefined ? String(req.body.dueDate || '').trim() : undefined;
    const allowedStatuses = new Set(['Active', 'Scheduled', 'Draft', 'Closed']);

    if (!allowedStatuses.has(status)) {
      throw ApiError.badRequest(
        `Invalid assessment status "${status}". Allowed: Active, Scheduled, Draft, Closed.`
      );
    }

    const [result]: any = dueDate
      ? await pool.query(
          'UPDATE assessments SET status = ?, due_date = ? WHERE id = ? AND COALESCE(institution_id, 1) = ?',
          [status, dueDate, req.params.id, institutionId]
        )
      : await pool.query(
          'UPDATE assessments SET status = ? WHERE id = ? AND COALESCE(institution_id, 1) = ?',
          [status, req.params.id, institutionId]
        );

    if (!result.affectedRows) {
      throw ApiError.notFound('Assessment not found');
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'ASSESSMENTS',
      details: `Updated assessment ID ${req.params.id} status to ${status}${dueDate ? ` (due ${dueDate})` : ''}`,
      userName: author,
      institutionId,
    });
    res.json(
      ApiResponse.ok(
        { id: String(req.params.id), status, dueDate },
        'Assessment status updated successfully'
      )
    );
  }),

  deleteAssessment: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      'DELETE FROM assessments WHERE id = ? AND COALESCE(institution_id, 1) = ?',
      [req.params.id, institutionId]
    );
    if (!result.affectedRows) {
      throw ApiError.notFound('Assessment not found');
    }
    await auditService.record({
      action: 'DELETE',
      resource: 'ASSESSMENTS',
      details: `Deleted assessment ID ${req.params.id}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: String(req.params.id), deleted: true }, 'Assessment deleted successfully'));
  }),

  verifySubmission: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const submissionId = req.params.id;
    const status = String(req.body.status || 'Graded').trim();
    const allowedStatuses = new Set(['Graded', 'Needs Revision']);
    if (!allowedStatuses.has(status)) {
      throw ApiError.badRequest(
        `Invalid submission status "${status}". Allowed: Graded, Needs Revision.`
      );
    }

    const [rows]: any = await pool.query(
      'SELECT id, student_name, task_title, current_score, max_score, notes FROM student_submissions WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [submissionId, institutionId]
    );
    if (!rows.length) {
      throw ApiError.notFound('Submission not found');
    }
    const existing = rows[0];
    const maxScore = Number(existing.max_score || 100);

    let nextScore: number | null =
      existing.current_score !== null && existing.current_score !== undefined
        ? Number(existing.current_score)
        : null;

    if (req.body.score !== undefined && req.body.score !== null && req.body.score !== '') {
      const parsed = Number(req.body.score);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > maxScore) {
        throw ApiError.badRequest(`Score must be a number between 0 and ${maxScore}.`);
      }
      nextScore = Math.round(parsed);
    } else if (status === 'Graded' && nextScore === null) {
      throw ApiError.badRequest(`Score (0-${maxScore}) is required when marking a submission as Graded.`);
    }

    const nextNotes =
      req.body.notes !== undefined
        ? String(req.body.notes || '').trim().slice(0, 1000)
        : String(existing.notes || '');

    await pool.query(
      `UPDATE student_submissions
       SET status = ?, current_score = ?, notes = ?, graded_by = ?, graded_at = NOW()
       WHERE id = ? AND COALESCE(institution_id, 1) = ?`,
      [status, nextScore, nextNotes || null, author, submissionId, institutionId]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'SUBMISSIONS',
      details: `Verified submission #${submissionId} (${existing.student_name} - ${existing.task_title}) -> ${status}${nextScore !== null ? ` (${nextScore}/${maxScore})` : ''}`,
      userName: author,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        {
          id: String(submissionId),
          status,
          score: nextScore,
          maxScore,
          notes: nextNotes,
          gradedBy: author,
        },
        'Submission verified successfully'
      )
    );
  }),

  // --- 7. MASTERFEEDBACK ---
  getFeedbacks: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM feedbacks WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const feedbacks = rows.map((f: any) => ({
      id: String(f.id),
      learnerName: f.learner_name,
      learnerId: f.learner_id,
      avatar: f.avatar,
      activityTitle: f.activity_title,
      activityType: f.activity_type,
      programClass: f.program_class,
      submittedAt: f.submitted_at,
      status: f.status,
      score: f.score,
      maxScore: f.max_score,
      feedbackText: f.feedback_text,
    }));
    res.json(ApiResponse.ok(feedbacks, 'MasterFeedback records retrieved'));
  }),

  createFeedback: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const {
      learnerName,
      learnerId,
      avatar,
      activityTitle,
      activityType,
      programClass,
      submittedAt,
      status,
      score,
      maxScore,
      feedbackText,
    } = req.body;
    const author = req.user?.name || 'Admin';

    const [result]: any = await pool.query(
      `INSERT INTO feedbacks (learner_name, learner_id, avatar, activity_title, activity_type, program_class, submitted_at, status, score, max_score, feedback_text, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        learnerName,
        learnerId || `USH24-${Math.floor(100 + Math.random() * 900)}`,
        avatar || '/image/avatar-rina.png',
        activityTitle,
        activityType || 'Writing',
        programClass || 'General English (USH)',
        submittedAt || 'Just now',
        status || 'Feedback Given',
        score ?? null,
        maxScore || 100,
        feedbackText || '',
        institutionId,
      ]
    );

    const [learnerRows]: any = await pool.query(
      'SELECT email, class_name FROM learners WHERE institution_id = ? AND (name = ? OR learner_id = ?) LIMIT 1',
      [institutionId, learnerName, learnerId || '']
    );
    const resolvedStudentEmail = learnerRows[0]?.email || 'rina@student.ush.ac.id';
    const classCodePart = String(programClass || '').includes(' - ')
      ? String(programClass).split(' - ')[1]
      : learnerRows[0]?.class_name || 'TOEFL-01';

    if (feedbackText) {
      await pool.query(
        `INSERT INTO teacher_feedbacks
         (student_name, student_email, student_avatar, class_code, category, feedback_text, author_name, author_role, date_label, status, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Program Admin', ?, 'Terkirim', ?)`,
        [
          learnerName,
          resolvedStudentEmail,
          avatar || '/image/avatar-rina.png',
          classCodePart,
          `${activityType || 'Writing'}: ${activityTitle}`,
          feedbackText,
          author,
          submittedAt || 'Baru saja',
          institutionId,
        ]
      );
    }

    await auditService.record({
      action: 'CREATE',
      resource: 'FEEDBACKS',
      details: `Created feedback for ${learnerName} (${activityTitle})`,
      userName: author,
      institutionId,
    });

    res.status(201).json(ApiResponse.created({ id: result.insertId, ...req.body }, 'Feedback created successfully'));
  }),

  updateFeedback: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const { status, score, feedbackText } = req.body;
    const author = req.user?.name || 'Admin';

    await pool.query(
      `UPDATE feedbacks SET status = ?, score = ?, feedback_text = ? WHERE id = ? AND institution_id = ?`,
      [status, score, feedbackText, id, institutionId]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'FEEDBACKS',
      details: `Updated feedback ID ${id} with status ${status}`,
      userName: author,
      institutionId,
    });

    res.json(ApiResponse.ok({ id, status, score }, 'Feedback submitted successfully'));
  }),

  deleteFeedback: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    await pool.query('DELETE FROM feedbacks WHERE id = ? AND institution_id = ?', [req.params.id, institutionId]);
    await auditService.record({
      action: 'DELETE',
      resource: 'FEEDBACKS',
      details: `Deleted feedback ID ${req.params.id}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Feedback record deleted'));
  }),

  // --- 8. SMF MONITORING ---
  getSmfEarlyWarning: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const explicitInst = Number(req.query.institutionId);
    const scopedInst = isSuperadmin
      ? Number.isFinite(explicitInst) && explicitInst > 0
        ? explicitInst
        : undefined
      : resolveInstitutionId(req);
    const riskFilter = typeof req.query.risk === 'string' ? req.query.risk.trim() : undefined;
    const data = await smfEarlyWarningService.computeEarlyWarnings({
      institutionId: scopedInst,
      riskFilter,
    });
    res.json(ApiResponse.ok(data, 'SMF early warning risk scores computed'));
  }),

  getLiveClassProofs: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const explicitInst = Number(req.query.institutionId);
    const scopedInst = isSuperadmin
      ? Number.isFinite(explicitInst) && explicitInst > 0
        ? explicitInst
        : undefined
      : resolveInstitutionId(req);
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
    const rows = await smfEarlyWarningService.listLiveClassProofs({
      institutionId: scopedInst,
      status,
    });
    res.json(ApiResponse.ok(rows, 'Live class attendance proofs retrieved'));
  }),

  verifyLiveClassProof: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      throw ApiError.badRequest('Invalid proof ID');
    }
    const isSuperadmin = req.user?.role === 'superadmin';
    const scopedInst = isSuperadmin ? undefined : resolveInstitutionId(req);
    const verifier = req.user?.name || 'Admin';
    const { status, note } = req.body;
    const updated = await smfEarlyWarningService.verifyLiveClassProof(
      id,
      status,
      verifier,
      note,
      scopedInst
    );
    await auditService.record({
      userId: req.user?.id,
      userName: verifier,
      userRole: req.user?.role || 'admin',
      action: 'UPDATE',
      resource: 'LIVE_CLASS_PROOF',
      details: `${status} live class proof #${id} for ${updated.studentEmail}`,
      institutionId: scopedInst || 1,
    });
    res.json(ApiResponse.ok(updated, `Live class proof marked as ${status}`));
  }),

  getSmfLive: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const rawProgram = typeof req.query.program === 'string' ? req.query.program.trim() : '';
    const rawClass = typeof req.query.classCode === 'string' ? req.query.classCode.trim() : '';
    const rawPeriod = typeof req.query.period === 'string' ? req.query.period.trim().toLowerCase() : '';

    const programFilter =
      rawProgram && !rawProgram.toLowerCase().includes('all') ? rawProgram : '';
    const classFilter =
      rawClass && !rawClass.toLowerCase().includes('all') ? rawClass : '';
    const periodDays =
      rawPeriod.includes('30') || rawPeriod.includes('month') && !rawPeriod.includes('3') && !rawPeriod.includes('6')
        ? 30
        : rawPeriod.includes('90') || rawPeriod.includes('3 month') || rawPeriod.includes('semester')
          ? 90
          : rawPeriod.includes('7') || rawPeriod.includes('week')
            ? 7
            : 0;

    // Resolve matching student emails if program or class filter is provided
    let filteredEmails: Set<string> | null = null;
    if (programFilter || classFilter) {
      const lConds = ['institution_id = ?'];
      const lParams: any[] = [institutionId];
      if (programFilter) {
        lConds.push('(LOWER(program) LIKE ? OR ? LIKE CONCAT("%", LOWER(program), "%"))');
        lParams.push(`%${programFilter.toLowerCase()}%`, programFilter.toLowerCase());
      }
      if (classFilter) {
        lConds.push('LOWER(class_name) = ?');
        lParams.push(classFilter.toLowerCase());
      }
      const [matchedLearners]: any = await pool.query(
        `SELECT LOWER(email) AS email FROM learners WHERE ${lConds.join(' AND ')}`,
        lParams
      );
      filteredEmails = new Set(matchedLearners.map((r: any) => String(r.email || '')).filter(Boolean));
    }

    const [quizRows]: any = await pool.query(
      periodDays > 0
        ? 'SELECT student_email, score FROM student_quiz_attempts WHERE institution_id = ? AND updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)'
        : 'SELECT student_email, score FROM student_quiz_attempts WHERE institution_id = ?',
      periodDays > 0 ? [institutionId, periodDays] : [institutionId]
    );
    const [examRows]: any = await pool.query(
      periodDays > 0
        ? "SELECT d.student_email, d.total_score, s.program_code FROM student_exam_drafts d LEFT JOIN assessment_sections s ON s.id = d.section_id WHERE d.institution_id = ? AND d.status IN ('submitted', 'graded') AND d.total_score IS NOT NULL AND d.updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)"
        : "SELECT d.student_email, d.total_score, s.program_code FROM student_exam_drafts d LEFT JOIN assessment_sections s ON s.id = d.section_id WHERE d.institution_id = ? AND d.status IN ('submitted', 'graded') AND d.total_score IS NOT NULL",
      periodDays > 0 ? [institutionId, periodDays] : [institutionId]
    );
    const [subRows]: any = await pool.query(
      periodDays > 0
        ? 'SELECT student_email, class_code, current_score FROM student_submissions WHERE institution_id = ? AND current_score IS NOT NULL AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)'
        : 'SELECT student_email, class_code, current_score FROM student_submissions WHERE institution_id = ? AND current_score IS NOT NULL',
      periodDays > 0 ? [institutionId, periodDays] : [institutionId]
    );
    const [surveyRows]: any = await pool.query(
      periodDays > 0
        ? 'SELECT id, student_name, student_email, program_code, instrument, scores_json, reflection_note, created_at FROM smf_survey_responses WHERE institution_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY) ORDER BY id DESC LIMIT 200'
        : 'SELECT id, student_name, student_email, program_code, instrument, scores_json, reflection_note, created_at FROM smf_survey_responses WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      periodDays > 0 ? [institutionId, periodDays] : [institutionId]
    );
    const [learnerRows]: any = await pool.query(
      'SELECT id, learner_id, name, email, program, class_name, progress, status FROM learners WHERE institution_id = ? ORDER BY progress ASC LIMIT 100',
      [institutionId]
    );

    const matchesEmail = (em: any) =>
      filteredEmails === null || filteredEmails.has(String(em || '').toLowerCase());

    const scopedQuizRows = quizRows.filter((r: any) => matchesEmail(r.student_email));
    const scopedExamRows = examRows.filter((r: any) => {
      if (programFilter && r.program_code && !programFilter.toUpperCase().includes(String(r.program_code).toUpperCase())) {
        return matchesEmail(r.student_email);
      }
      return matchesEmail(r.student_email);
    });
    const scopedSubRows = subRows.filter((r: any) => {
      if (classFilter && String(r.class_code || '').toLowerCase() === classFilter.toLowerCase()) return true;
      return matchesEmail(r.student_email);
    });
    const scopedSurveyRows = surveyRows.filter((r: any) => {
      if (programFilter && !classFilter && String(r.program_code || '').toLowerCase() && programFilter.toUpperCase().includes(String(r.program_code).toUpperCase())) {
        return true;
      }
      return matchesEmail(r.student_email);
    });
    const scopedLearnerRows = learnerRows.filter((l: any) => {
      if (programFilter && !String(l.program || '').toLowerCase().includes(programFilter.toLowerCase()) && !programFilter.toLowerCase().includes(String(l.program || '').toLowerCase())) {
        return false;
      }
      if (classFilter && String(l.class_name || '').toLowerCase() !== classFilter.toLowerCase()) {
        return false;
      }
      return true;
    });

    const avg = (nums: number[]) =>
      nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : 0;

    const quizNums = scopedQuizRows
      .map((r: any) => (r.score !== null && r.score !== undefined ? Number(r.score) : NaN))
      .filter((n: number) => Number.isFinite(n));
    const testNums = scopedExamRows
      .map((r: any) => (r.total_score !== null && r.total_score !== undefined ? Number(r.total_score) : NaN))
      .filter((n: number) => Number.isFinite(n));
    const assignNums = scopedSubRows
      .map((r: any) => (r.current_score !== null && r.current_score !== undefined ? Number(r.current_score) : NaN))
      .filter((n: number) => Number.isFinite(n));

    const quizPct = avg(quizNums);
    const testPct = avg(testNums);
    const assignPct = avg(assignNums);

    const activeCategoryAvgs: number[] = [];
    if (quizNums.length > 0) activeCategoryAvgs.push(quizPct);
    if (testNums.length > 0) activeCategoryAvgs.push(testPct);
    if (assignNums.length > 0) activeCategoryAvgs.push(assignPct);
    const moelasScore =
      activeCategoryAvgs.length > 0
        ? Number(((activeCategoryAvgs.reduce((a, b) => a + b, 0) / (activeCategoryAvgs.length * 100)) * 5).toFixed(1))
        : 0;

    const fuspoelRows = scopedSurveyRows.filter((r: any) => r.instrument === 'FUSPOEL');
    const oselRows = scopedSurveyRows.filter((r: any) => r.instrument === 'OSEL_OSE');

    const parseScores = (rows: any[]) =>
      rows.map((r) => {
        try {
          return JSON.parse(r.scores_json || '{}');
        } catch {
          return {};
        }
      });

    const fusParsed = parseScores(fuspoelRows);
    const fusFeedbackQuality = avg(fusParsed.map((s) => Number(s.feedbackQuality)).filter(Boolean));
    const fusUsefulness = avg(fusParsed.map((s) => Number(s.usefulness)).filter(Boolean));
    const fusSatisfaction = avg(fusParsed.map((s) => Number(s.satisfaction)).filter(Boolean));
    const fusPerception = avg(fusParsed.map((s) => Number(s.perception)).filter(Boolean));
    const fusOverall = Number(((fusFeedbackQuality + fusUsefulness + fusSatisfaction + fusPerception) / 4).toFixed(1));

    const oselParsed = parseScores(oselRows);
    const oselGoal = avg(oselParsed.map((s) => Number(s.goalSetting)).filter(Boolean));
    const oselStrategy = avg(oselParsed.map((s) => Number(s.strategyReflection)).filter(Boolean));
    const oselBehavioral = avg(oselParsed.map((s) => Number(s.behavioralEngagement)).filter(Boolean));
    const oselCognitive = avg(oselParsed.map((s) => Number(s.cognitiveEngagement)).filter(Boolean));
    const oselEmotional = avg(oselParsed.map((s) => Number(s.emotionalEngagement)).filter(Boolean));
    const oselSocial = avg(oselParsed.map((s) => Number(s.socialEngagement)).filter(Boolean));
    const oselOverall = Number(
      ((oselGoal + oselStrategy + oselBehavioral + oselCognitive + oselEmotional + oselSocial) / 6).toFixed(1)
    );

    const atRiskLearners = scopedLearnerRows
      .filter((l: any) => l.status === 'At Risk' || Number(l.progress || 0) < 55)
      .slice(0, 10)
      .map((l: any) => ({
        id: String(l.id),
        learnerId: l.learner_id,
        name: l.name,
        email: l.email,
        program: l.program,
        className: l.class_name,
        progress: Number(l.progress || 0),
        status: l.status,
        aiRecommendation:
          Number(l.progress || 0) < 40
            ? 'Schedule a tutor session and review the last unfinished task.'
            : 'Send a deadline reminder and review the latest feedback.',
      }));

    const [pendingRows]: any = await pool.query(
      classFilter
        ? `SELECT id, student_name, class_code, task_title
           FROM student_submissions
           WHERE institution_id = ? AND status = 'Pending' AND LOWER(class_code) = ?
           ORDER BY id DESC LIMIT 12`
        : `SELECT id, student_name, class_code, task_title
           FROM student_submissions
           WHERE institution_id = ? AND status = 'Pending'
           ORDER BY id DESC LIMIT 12`,
      classFilter ? [institutionId, classFilter.toLowerCase()] : [institutionId]
    );
    const followUps = [
      ...atRiskLearners.map((learner: any) => ({
        id: `risk-${learner.id}`,
        who: learner.name,
        why: `${learner.className || 'Class'} progress is ${learner.progress}%.`,
        action: learner.aiRecommendation,
      })),
      ...pendingRows.map((row: any) => ({
        id: `grade-${row.id}`,
        who: row.student_name,
        why: `${row.task_title} in ${row.class_code} is still ungraded.`,
        action: 'Open grading and return feedback.',
      })),
    ];

    res.json(
      ApiResponse.ok(
        {
          moelas: {
            score: moelasScore,
            quizAnalytics: quizPct,
            testAnalytics: testPct,
            assignmentAnalytics: assignPct,
            recordsCount: scopedQuizRows.length + scopedExamRows.length + scopedSubRows.length,
          },
          fuspoel: {
            score: fusOverall,
            feedbackQuality: fusFeedbackQuality,
            usefulness: fusUsefulness,
            satisfaction: fusSatisfaction,
            perception: fusPerception,
            responseCount: fuspoelRows.length,
          },
          oselOse: {
            score: oselOverall,
            goalSetting: oselGoal,
            strategyReflection: oselStrategy,
            behavioralEngagement: oselBehavioral,
            cognitiveEngagement: oselCognitive,
            emotionalEngagement: oselEmotional,
            socialEngagement: oselSocial,
            responseCount: oselRows.length,
          },
          atRiskLearners,
          followUps,
          recentReflections: scopedSurveyRows
            .filter((r: any) => r.reflection_note)
            .slice(0, 6)
            .map((r: any) => ({
              id: String(r.id),
              studentName: r.student_name,
              programCode: r.program_code,
              instrument: r.instrument,
              note: r.reflection_note,
              createdAt: r.created_at,
            })),
        },
        'Live SMF (MOELAS, FUSPOEL, OSEL-OSE) analytics retrieved'
      )
    );
  }),

  getSmfMonitoring: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [dimensions]: any = await pool.query('SELECT * FROM smf_dimensions WHERE institution_id = ? LIMIT 100', [institutionId]);
    const [phases]: any = await pool.query('SELECT * FROM smf_phases WHERE institution_id = ? LIMIT 100', [institutionId]);
    const [metrics]: any = await pool.query('SELECT * FROM smf_metrics WHERE institution_id = ? LIMIT 100', [institutionId]);
    const [interventions]: any = await pool.query('SELECT * FROM smf_interventions WHERE institution_id = ? ORDER BY id DESC LIMIT 100', [institutionId]);

    res.json(ApiResponse.ok({
      metrics,
      dimensions: dimensions.map((d: any) => ({
        id: String(d.id),
        code: d.code,
        name: d.name,
        score: Number(d.score),
        maxScore: Number(d.max_score),
        change: d.change_text,
        isPositive: Boolean(d.is_positive),
        clarity: Number(d.item_clarity),
        consistency: Number(d.item_consistency),
        usefulness: Number(d.item_usefulness),
        fairness: Number(d.item_fairness),
      })),
      phases: phases.map((p: any) => ({
        phaseName: p.phase_name,
        completionRate: p.completion_rate,
        avgScore: p.avg_score,
      })),
      interventions: interventions.map((i: any) => ({
        id: String(i.id),
        title: i.title,
        targetGroup: i.target_group,
        phase: i.phase,
        status: i.status || 'Active',
      })),
    }, 'SMF monitoring framework metrics loaded'));
  }),

  createSmfIntervention: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, targetGroup, phase } = req.body;
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO smf_interventions (institution_id, title, target_group, phase, status)
       VALUES (?, ?, ?, ?, 'Active')`,
      [institutionId, title, targetGroup, phase]
    );
    await auditService.record({
      action: 'CREATE',
      resource: 'SMF_INTERVENTIONS',
      details: `Created SMF intervention '${title}' for ${targetGroup} (${phase})`,
      userName: author,
      institutionId,
    });
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          targetGroup,
          phase,
          status: 'Active',
        },
        'SMF intervention created'
      )
    );
  }),

  getAcademicCalendar: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM academic_calendar_events WHERE institution_id = ? ORDER BY start_date ASC, id ASC LIMIT 200',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          title: r.title,
          eventType: r.event_type,
          startDate: r.start_date ? String(r.start_date).slice(0, 10) : '',
          endDate: r.end_date ? String(r.end_date).slice(0, 10) : '',
          notes: r.notes || '',
        })),
        'Academic calendar retrieved'
      )
    );
  }),

  createAcademicEvent: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, eventType, startDate, endDate, notes } = req.body;
    const [result]: any = await pool.query(
      `INSERT INTO academic_calendar_events (title, event_type, start_date, end_date, notes, institution_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, eventType || 'academic', startDate, endDate || null, notes || '', institutionId]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          eventType: eventType || 'academic',
          startDate,
          endDate: endDate || '',
          notes: notes || '',
        },
        'Academic calendar event saved'
      )
    );
  }),

  deleteAcademicEvent: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    await pool.query('DELETE FROM academic_calendar_events WHERE id = ? AND institution_id = ?', [
      req.params.id,
      institutionId,
    ]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Academic calendar event removed'));
  }),

  getZoomSchedules: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM zoom_schedules WHERE institution_id = ? ORDER BY start_at ASC, id ASC LIMIT 200',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          title: r.title,
          classCode: r.class_code || '',
          hostName: r.host_name,
          meetingUrl: r.meeting_url,
          startAt: r.start_at,
          durationMinutes: Number(r.duration_minutes || 90),
          notes: r.notes || '',
        })),
        'Zoom schedules retrieved'
      )
    );
  }),

  createZoomSchedule: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, classCode, hostName, meetingUrl, startAt, durationMinutes, notes } = req.body;
    const [result]: any = await pool.query(
      `INSERT INTO zoom_schedules (title, class_code, host_name, meeting_url, start_at, duration_minutes, notes, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, classCode || null, hostName, meetingUrl, startAt, durationMinutes || 90, notes || '', institutionId]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          classCode: classCode || '',
          hostName,
          meetingUrl,
          startAt,
          durationMinutes: Number(durationMinutes || 90),
          notes: notes || '',
        },
        'Zoom schedule saved'
      )
    );
  }),

  deleteZoomSchedule: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    await pool.query('DELETE FROM zoom_schedules WHERE id = ? AND institution_id = ?', [
      req.params.id,
      institutionId,
    ]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Zoom schedule removed'));
  }),

  getGradeReports: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const rows = await buildGradeReport(institutionId);
    res.json(ApiResponse.ok(rows, 'Live student grade report retrieved'));
  }),

  exportGradeReports: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const rows = await buildGradeReport(institutionId);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="student-grade-report.csv"');
    res.send(gradeReportToCsv(rows));
  }),

  getAnalyticsSummary: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const summary = await buildAnalyticsSummary(institutionId);
    res.json(ApiResponse.ok(summary, 'Live analytics summary retrieved'));
  }),

  getReportDownloads: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      `SELECT id, title, format, created_at FROM report_downloads
       WHERE institution_id = ? ORDER BY created_at DESC LIMIT 20`,
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((row: any) => ({
          id: String(row.id),
          title: row.title,
          format: row.format,
          date: new Date(row.created_at).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        })),
        'Report download history retrieved'
      )
    );
  }),

  createReportDownload: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, format } = req.body;
    const [result]: any = await pool.query(
      'INSERT INTO report_downloads (title, format, institution_id) VALUES (?, ?, ?)',
      [title, format, institutionId]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          format,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        },
        'Report download recorded'
      )
    );
  }),

  // --- 9. REPORTS & ANALYTICS ---
  getReports: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [topClasses]: any = await pool.query(
      'SELECT * FROM top_classes WHERE institution_id = ? ORDER BY rank_no ASC LIMIT 200',
      [institutionId]
    );
    res.json(ApiResponse.ok({
      topClasses: topClasses.map((t: any) => ({
        rank: t.rank_no,
        className: t.class_name,
        program: t.program,
        learners: t.learners_count,
        completionRate: t.completion_rate,
        avgScore: t.avg_score,
        engagement: t.engagement,
      })),
    }, 'Reports analytics loaded'));
  }),

  // --- 10. ANNOUNCEMENTS ---
  getAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const role = req.user?.role || 'admin';
    const isSuperadmin = role === 'superadmin';
    const qInst = Number(req.query.institutionId);
    const scopedInst = isSuperadmin
      ? Number.isFinite(qInst) && qInst > 0
        ? qInst
        : undefined
      : resolveInstitutionId(req);

    const { announcements, meta } = await announcementService.listForStaff({
      role,
      userId: req.user?.id,
      scopedInstitutionId: scopedInst,
    });

    res.json(ApiResponse.ok(announcements, 'Announcements retrieved', meta));
  }),

  createAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const reqRole = req.user?.role || 'admin';
    const created = await announcementService.create(
      req.body,
      author,
      reqRole,
      institutionId,
      req.user?.id
    );
    const msg =
      'broadcastAllCampuses' in created && created.broadcastAllCampuses
        ? `Announcement broadcast to ${created.createdCount} campus(es)`
        : 'Announcement published successfully';
    res.status(201).json(ApiResponse.created(created, msg));
  }),

  updateAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const hasExplicitInst = Boolean(
      req.query?.institutionId ?? req.body?.institutionId ?? req.headers['x-institution-id']
    );
    const updated = await announcementService.update(
      String(req.params.id),
      req.body,
      req.user?.name || 'Admin',
      isSuperadmin,
      resolveInstitutionId(req),
      hasExplicitInst
    );
    res.json(ApiResponse.ok(updated, 'Announcement updated successfully'));
  }),

  updateAnnouncementStatus: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const hasExplicitInst = Boolean(
      req.query?.institutionId ?? req.body?.institutionId ?? req.headers['x-institution-id']
    );
    const updated = await announcementService.updateStatus(
      String(req.params.id),
      req.body.status,
      req.user?.name || 'Admin',
      isSuperadmin,
      resolveInstitutionId(req),
      hasExplicitInst
    );
    res.json(ApiResponse.ok(updated, 'Announcement status updated successfully'));
  }),

  deleteAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const hasExplicitInst = Boolean(
      req.query?.institutionId ?? req.headers['x-institution-id']
    );
    const removed = await announcementService.remove(
      String(req.params.id),
      req.user?.name || 'Admin',
      isSuperadmin,
      resolveInstitutionId(req),
      hasExplicitInst
    );
    res.json(ApiResponse.ok(removed, 'Announcement removed'));
  }),

  bulkAnnouncementAction: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const rawInst = req.body?.institutionId ?? req.query?.institutionId ?? req.headers['x-institution-id'];
    const parsedInst = Number(rawInst);
    const scopedInst = isSuperadmin
      ? Number.isFinite(parsedInst) && parsedInst > 0
        ? parsedInst
        : undefined
      : resolveInstitutionId(req);

    const result = await announcementService.bulkAction(
      req.body.ids,
      req.body.action,
      req.user?.name || 'Admin',
      scopedInst
    );
    res.json(
      ApiResponse.ok(
        result,
        `Bulk ${req.body.action} applied to ${result.affectedCount} announcement(s)`
      )
    );
  }),

  markStaffAnnouncementRead: asyncHandler(async (req: Request, res: Response) => {
    const annId = Number(req.params.id);
    if (!Number.isFinite(annId) || annId <= 0) {
      throw ApiError.badRequest('Invalid announcement ID.');
    }
    let userId = req.user?.id;
    if (!userId && req.user?.email) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [req.user.email]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    if (!userId) {
      throw ApiError.unauthorized('Authentication required to record read receipt.');
    }
    const role = req.user?.role || 'admin';
    const isSuperadmin = role === 'superadmin';
    const isTeacherOnly = role === 'tutor';
    const scopedInst = isSuperadmin ? undefined : resolveInstitutionId(req);

    const result = await announcementService.markRead(
      annId,
      userId,
      scopedInst,
      isTeacherOnly
    );
    res.json(ApiResponse.ok(result, 'Announcement marked as read'));
  }),

  // --- 11. SETTINGS ---
  getSettings: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM institution_profile WHERE institution_id = ? LIMIT 1',
      [institutionId]
    );
    if (rows.length === 0) {
      return res.json(ApiResponse.ok({
        institutionName: '',
        institutionType: 'University',
        address: '',
        website: '',
        contactEmail: '',
        contactPhone: '',
        description: '',
        logoUrl: '',
        platformName: 'ELINGWAY',
        primaryColor: '#10b981',
        secondaryColor: '#6366f1',
        accentColor: '#f59e0b',
        contactPersonName: '',
        contactPersonEmail: '',
        contactPersonPosition: '',
        contactPersonPhone: '',
        language: 'English',
        timezone: '(GMT+7) Jakarta',
        dateFormat: 'Mar 15, 2025',
        timeFormat: '24-hour (15:30)',
        portalPreferences: {},
      }, 'Default institution profile'));
    }
    const s = rows[0];
    res.json(ApiResponse.ok({
      institutionName: s.institution_name,
      institutionType: s.institution_type,
      address: s.address,
      website: s.website,
      contactEmail: s.contact_email,
      contactPhone: s.contact_phone,
      description: s.description,
      logoUrl: s.logo_url,
      platformName: s.platform_name,
      primaryColor: s.primary_color,
      secondaryColor: s.secondary_color,
      accentColor: s.accent_color,
      contactPersonName: s.contact_person_name,
      contactPersonEmail: s.contact_person_email,
      contactPersonPosition: s.contact_person_position,
      contactPersonPhone: s.contact_person_phone,
      language: s.language,
      timezone: s.timezone,
      dateFormat: s.date_format,
      timeFormat: s.time_format,
      portalPreferences: (() => {
        try {
          return s.portal_preferences ? JSON.parse(s.portal_preferences) : {};
        } catch {
          return {};
        }
      })(),
    }, 'Institution profile retrieved'));
  }),

  updateSettings: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const b = req.body;
    const author = req.user?.name || 'Admin';
    const instName = b.institutionName || b.name || 'Universitas Sugeng Hartono (USH)';
    const instType = b.institutionType || b.type || 'Higher Education Institution';
    const instPhone = b.contactPhone || b.phone || '';

    const [updateRes]: any = await pool.query(
      `UPDATE institution_profile SET
        institution_name = ?, institution_type = ?, address = ?, website = ?,
        contact_email = ?, contact_phone = ?, description = ?,
        platform_name = ?, primary_color = ?, secondary_color = ?, accent_color = ?,
        contact_person_name = ?, contact_person_email = ?, contact_person_position = ?, contact_person_phone = ?,
        language = ?, timezone = ?, date_format = ?, time_format = ?
       WHERE institution_id = ?`,
      [
        instName, instType, b.address, b.website,
        b.contactEmail, instPhone, b.description,
        b.platformName, b.primaryColor, b.secondaryColor, b.accentColor,
        b.contactPersonName, b.contactPersonEmail, b.contactPersonPosition, b.contactPersonPhone,
        b.language, b.timezone, b.dateFormat, b.timeFormat,
        institutionId,
      ]
    );

    if (b.portalPreferences && typeof b.portalPreferences === 'object') {
      await pool.query(
        'UPDATE institution_profile SET portal_preferences = ? WHERE institution_id = ?',
        [JSON.stringify(b.portalPreferences), institutionId]
      );
    }

    if (updateRes.affectedRows === 0) {
      await pool.query(
        `INSERT INTO institution_profile (
          institution_id, institution_name, institution_type, address, website,
          contact_email, contact_phone, description,
          platform_name, primary_color, secondary_color, accent_color,
          contact_person_name, contact_person_email, contact_person_position, contact_person_phone,
          language, timezone, date_format, time_format
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          institutionId,
          instName, instType, b.address, b.website,
          b.contactEmail, instPhone, b.description,
          b.platformName, b.primaryColor, b.secondaryColor, b.accentColor,
          b.contactPersonName, b.contactPersonEmail, b.contactPersonPosition, b.contactPersonPhone,
          b.language, b.timezone, b.dateFormat, b.timeFormat,
        ]
      );
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'SETTINGS',
      details: 'Updated institution settings profile and branding',
      userName: author,
      institutionId,
    });

    res.json(ApiResponse.ok(b, 'Settings updated successfully'));
  }),

  getAdminUsers: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       WHERE institution_id = ? AND role IN ('admin', 'program_manager')
       ORDER BY id ASC LIMIT 200`,
      [institutionId]
    );
    const mapped = rows.map((u: any) => ({
      id: String(u.id),
      name: u.name,
      email: u.email,
      role: u.role === 'program_manager' ? 'Program Manager' : 'Coordinator',
      status: u.is_active ? 'Active' : 'Invited',
      lastLogin: u.created_at
        ? new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Active',
    }));
    res.json(ApiResponse.ok(mapped, 'Admin users retrieved'));
  }),

  inviteAdminUser: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { name, email, role, password } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    const author = req.user?.name || 'Admin';
    const dbRole = String(role || '').toLowerCase().includes('manager') ? 'program_manager' : 'admin';

    const [existingUsers]: any = await pool.query(
      'SELECT id, role, institution_id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [cleanEmail]
    );
    if (existingUsers.length > 0) {
      const existing = existingUsers[0];
      if (existing.role === 'superadmin' || Number(existing.institution_id) !== institutionId) {
        throw ApiError.conflict('This email address is already registered to another organization or privileged account.');
      }
      await pool.query(
        'UPDATE users SET name = ?, role = ?, is_active = 1 WHERE id = ? AND institution_id = ?',
        [name, dbRole, existing.id, institutionId]
      );
      await auditService.record({
        action: 'UPDATE',
        resource: 'USERS',
        details: `Updated admin user ${name} (${cleanEmail}) as ${role}`,
        userName: author,
        institutionId,
      });
      res.status(200).json(
        ApiResponse.ok(
          {
            id: String(existing.id),
            name,
            email: cleanEmail,
            role: role || 'Program Manager',
            status: 'Active',
            lastLogin: 'Updated',
          },
          'Admin user updated successfully'
        )
      );
      return;
    }

    const tempHash = await bcrypt.hash(String(password), 12);

    const [result]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [name, cleanEmail, tempHash, dbRole, institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'USERS',
      details: `Invited admin user ${name} (${cleanEmail}) as ${role}`,
      userName: author,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId || Date.now()),
          name,
          email: cleanEmail,
          role: role || 'Program Manager',
          status: 'Invited',
          lastLogin: 'Pending invite',
        },
        'Admin user invited successfully'
      )
    );
  }),

  // --- 12. AUDIT LOGS ---
  getAuditLogs: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const logs = await auditService.getRecentLogs(30, institutionId);
    res.json(ApiResponse.ok(logs, 'Audit logs retrieved'));
  }),

  // --- 13. HELP & SUPPORT ---
  getSupport: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [tickets]: any = await pool.query(
      'SELECT * FROM support_tickets WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      [institutionId]
    );
    const [articles]: any = await pool.query('SELECT * FROM articles ORDER BY reads_count DESC LIMIT 100');

    res.json(ApiResponse.ok({
      tickets: tickets.map((t: any) => ({
        id: String(t.id),
        ticketId: t.ticket_id,
        subject: t.subject,
        status: t.status,
        lastUpdated: t.last_updated,
        category: t.category,
        priority: t.priority,
        description: t.description || '',
      })),
      articles: articles.map((a: any) => ({
        id: String(a.id),
        title: a.title,
        category: a.category,
        readsCount: a.reads_count,
      })),
    }, 'Support center data loaded'));
  }),

  createSupportTicket: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { subject, category, priority, description } = req.body;
    const ticketId = `#ELW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    const [result]: any = await pool.query(
      `INSERT INTO support_tickets (ticket_id, subject, status, last_updated, category, priority, created_by_email, description, institution_id)
       VALUES (?, ?, 'Open', ?, ?, ?, ?, ?, ?)`,
      [ticketId, subject, now, category || 'General', priority || 'Medium', req.user?.email || null, description || '', institutionId]
    );

    res.status(201).json(ApiResponse.created({
      id: String(result.insertId),
      ticketId,
      subject,
      status: 'Open',
      lastUpdated: now,
      category: category || 'General',
      priority: priority || 'Medium',
      description: description || '',
    }, 'Support ticket opened successfully'));
  }),

  // 14. Payment Status & Class/Cohort Payment Submission
  getPayments: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [paymentRows]: any = await pool.query(
      'SELECT * FROM program_payments WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      [institutionId]
    );
    const [methodRows]: any = await pool.query(
      'SELECT id, name, account_number, account_holder, instructions FROM payment_methods WHERE institution_id = ? AND is_active = 1 ORDER BY id DESC',
      [institutionId]
    );
    const [progRows]: any = await pool.query(
      'SELECT id, code, name, price, discount_price, currency, billing_cycle FROM programs WHERE institution_id = ? ORDER BY id ASC',
      [institutionId]
    );
    const [classRows]: any = await pool.query(
      'SELECT id, name, program, tutor FROM classes WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      [institutionId]
    );
    const [instRows]: any = await pool.query(
      'SELECT institution_name FROM institution_profile WHERE institution_id = ? OR id = 1 ORDER BY id DESC LIMIT 1',
      [institutionId]
    );
    const [learnerCountRows]: any = await pool.query(
      'SELECT COUNT(*) AS total FROM learners WHERE institution_id = ?',
      [institutionId]
    );
    const registeredStudents = Number(learnerCountRows[0]?.total || 0);
    const defaultInstitutionName = instRows[0]?.institution_name || 'Universitas Sugeng Hartono (USH)';

    // Heal inflated batch student_count (re-import used to accumulate).
    // Only for Pending import-batch rows; manual submissions stay as entered.
    const progPriceByCode = new Map<string, number>();
    for (const p of progRows) {
      const unit =
        p.discount_price !== null && p.discount_price !== undefined
          ? Number(p.discount_price)
          : Number(p.price ?? 0);
      progPriceByCode.set(String(p.code || '').toUpperCase(), unit);
    }
    for (const r of paymentRows) {
      const email = String(r.student_email || '').toLowerCase();
      const isImportBatch =
        r.status === 'Pending' &&
        (email.startsWith('batch-') || String(r.student_name || '').startsWith('Batch '));
      if (!isImportBatch) continue;
      const className = String(r.class_name || '').trim();
      const programCode = String(r.program_code || '').trim();
      if (!className) continue;
      const [classCountRows]: any = await pool.query(
        `SELECT COUNT(*) AS total FROM learners
         WHERE institution_id = ?
           AND LOWER(TRIM(class_name)) = LOWER(TRIM(?))
           AND (
             UPPER(program) LIKE CONCAT('%', UPPER(?), '%')
             OR UPPER(SUBSTRING_INDEX(program, ' ', 1)) = UPPER(?)
           )`,
        [institutionId, className, programCode, programCode]
      );
      const actualCount = Number(classCountRows[0]?.total || 0);
      if (actualCount <= 0) continue;
      const stored = Number(r.student_count || 0);
      if (stored === actualCount) continue;
      const unit = progPriceByCode.get(programCode.toUpperCase()) ?? 0;
      const nextAmount = unit > 0 ? unit * actualCount : Number(r.amount || 0);
      await pool.query(
        `UPDATE program_payments
         SET student_count = ?, amount = ?, student_name = ?
         WHERE id = ? AND institution_id = ?`,
        [
          actualCount,
          nextAmount,
          `Batch ${className} (${actualCount} siswa)`,
          r.id,
          institutionId,
        ]
      );
      r.student_count = actualCount;
      r.amount = nextAmount;
      r.student_name = `Batch ${className} (${actualCount} siswa)`;
    }

    res.json(
      ApiResponse.ok({
        defaultInstitutionName,
        registeredStudents,
        payments: paymentRows.map((r: any) => ({
          id: String(r.id),
          studentEmail: r.student_email,
          studentName: r.student_name,
          programCode: r.program_code,
          programName: r.program_name,
          className: r.class_name || '',
          institutionName: r.institution_name || defaultInstitutionName,
          studentCount: Number(r.student_count || 1),
          amount: Number(r.amount || 0),
          currency: r.currency || 'IDR',
          paymentMethod: r.payment_method || 'Bank Transfer',
          paymentProofNote: r.payment_proof_note || '',
          proofFileId: r.proof_file_id || null,
          status: r.status || 'Pending',
          reviewedBy: r.reviewed_by || null,
          reviewedAt: r.reviewed_at || null,
          createdAt: r.created_at,
        })),
        paymentMethods: methodRows.map((m: any) => ({
          id: String(m.id),
          name: m.name,
          accountNumber: m.account_number || '',
          accountHolder: m.account_holder || '',
          instructions: m.instructions || '',
        })),
        programs: progRows.map((p: any) => ({
          id: String(p.id),
          code: p.code,
          name: p.name,
          unitPrice:
            p.discount_price !== null && p.discount_price !== undefined
              ? Number(p.discount_price)
              : Number(p.price ?? 0),
          regularPrice: Number(p.price ?? 0),
          currency: p.currency || 'IDR',
          billingCycle: p.billing_cycle || 'Per Program',
        })),
        classes: classRows.map((c: any) => ({
          id: String(c.id),
          name: c.name,
          program: c.program || '',
          tutor: c.tutor || '',
        })),
      })
    );
  }),

  submitPayment: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const {
      programCode,
      className,
      institutionName,
      studentCount,
      studentName,
      studentEmail,
      paymentMethod,
      paymentProofNote,
      proofFileId,
    } = req.body || {};

    if (!programCode || !String(className || '').trim()) {
      res.status(400).json({
        success: false,
        message: 'programCode and className are required',
      });
      return;
    }

    const count = Math.max(1, Number(studentCount) || 1);
    const [progRows]: any = await pool.query(
      `SELECT code, name, price, discount_price, currency FROM programs
       WHERE institution_id = ? AND (UPPER(code) = UPPER(?) OR LOWER(name) = LOWER(?))
       LIMIT 1`,
      [institutionId, programCode, programCode]
    );
    const prog = progRows[0];
    const resolvedCode = prog?.code || String(programCode).trim().toUpperCase();
    const resolvedName = prog?.name || `${resolvedCode} Program`;
    const unitPrice =
      prog?.discount_price !== null && prog?.discount_price !== undefined
        ? Number(prog.discount_price)
        : Number(prog?.price ?? 0);
    const totalAmount = unitPrice * count;
    const currency = prog?.currency || 'IDR';
    const cleanClass = String(className).trim();
    const actor = req.user?.name || 'Institution Admin';

    const resolvedStudentName =
      String(studentName || '').trim() || `Batch ${cleanClass} (${count} siswa)`;
    const resolvedStudentEmail =
      String(studentEmail || '').trim().toLowerCase() ||
      `batch-${cleanClass.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@campus.local`;

    const [result]: any = await pool.query(
      `INSERT INTO program_payments
       (student_email, student_name, program_code, program_name, class_name, institution_name, student_count, amount, currency, payment_method, payment_proof_note, proof_file_id, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        resolvedStudentEmail,
        resolvedStudentName,
        resolvedCode,
        resolvedName,
        cleanClass,
        String(institutionName || '').trim(),
        count,
        totalAmount,
        currency,
        String(paymentMethod || 'Bank Transfer').trim(),
        String(paymentProofNote || `Submitted by ${actor}`).trim(),
        proofFileId ? String(proofFileId) : null,
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'PROGRAM_PAYMENTS',
      details: `Admin submitted payment #${result.insertId} for ${cleanClass} (${count} students, ${resolvedCode})`,
      userName: actor,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          status: 'Pending',
          amount: totalAmount,
          currency,
        },
        'Payment submitted for Superadmin ACC'
      )
    );
  }),

  updatePaymentProof: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid payment ID' });
      return;
    }
    const { className, institutionName, paymentMethod, paymentProofNote, proofFileId } = req.body || {};
    await pool.query(
      `UPDATE program_payments
       SET class_name = COALESCE(NULLIF(?, ''), class_name),
           institution_name = COALESCE(NULLIF(?, ''), institution_name),
           payment_method = COALESCE(NULLIF(?, ''), payment_method),
           payment_proof_note = COALESCE(NULLIF(?, ''), payment_proof_note),
           proof_file_id = COALESCE(?, proof_file_id)
       WHERE id = ? AND institution_id = ?`,
      [
        String(className || '').trim(),
        String(institutionName || '').trim(),
        String(paymentMethod || '').trim(),
        String(paymentProofNote || '').trim(),
        proofFileId ? String(proofFileId) : null,
        id,
        institutionId,
      ]
    );
    res.json(ApiResponse.ok({ id: String(id) }, 'Transfer proof updated'));
  }),

  // 15. Bulk Import Learners (Excel/CSV) with Aggregate Class Payment + Reset Password
  bulkImportLearners: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { batchClassName, rows, defaultPassword } = req.body || {};
    const actor = req.user?.name || 'Admin';

    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ success: false, message: 'rows array is required' });
      return;
    }

    // Enforce B2B seat quota & contract expiry before creating new learner seats
    const candidateEmails = Array.from(
      new Set(
        rows
          .slice(0, 500)
          .map((r: any) => String(r?.email || '').trim().toLowerCase())
          .filter((e: string) => e.includes('@'))
      )
    );
    let estimatedNewSeats = candidateEmails.length;
    if (candidateEmails.length > 0) {
      const [existingEmails]: any = await pool.query(
        'SELECT LOWER(email) AS email FROM learners WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) IN (?)',
        [institutionId, candidateEmails]
      );
      estimatedNewSeats = Math.max(0, candidateEmails.length - (existingEmails?.length || 0));
    }
    await checkInstitutionSeatAndContract(institutionId, estimatedNewSeats);

    const customDefault = typeof defaultPassword === 'string' ? defaultPassword.trim() : '';
    const batchTempPassword =
      customDefault.length >= 6 && customDefault.length <= 128
        ? customDefault
        : generateTempPassword();
    const defaultPasswordHash = await bcrypt.hash(batchTempPassword, 10);
    const createdLearners: any[] = [];
    let skipped = 0;
    let newAccountsCreated = 0;

    // Group counts by (programCode, className) for 1 aggregate payment per class
    const batchGroups = new Map<
      string,
      { programCode: string; programName: string; className: string; count: number; unitPrice: number; currency: string }
    >();
    const touchedClasses = new Map<number, string>();

    for (let i = 0; i < rows.length && i < 500; i++) {
      const r = rows[i] || {};
      const name = String(r.name || '').trim();
      const email = String(r.email || '').trim().toLowerCase();
      if (!name || !email || !email.includes('@')) {
        skipped++;
        continue;
      }

      // Skip rows whose email already belongs to a non-student account or another campus
      const [existingUserRows]: any = await pool.query(
        'SELECT id, role, COALESCE(institution_id, 1) AS institution_id FROM users WHERE LOWER(email) = ? LIMIT 1',
        [email]
      );
      if (
        existingUserRows.length > 0 &&
        (existingUserRows[0].role !== 'student' ||
          Number(existingUserRows[0].institution_id || 1) !== institutionId)
      ) {
        skipped++;
        continue;
      }

      const programRaw = String(r.program || 'GLORY Program').trim();
      const rawClass =
        String(r.batchClassName || batchClassName || r.classCode || 'Unassigned').trim() || 'Unassigned';
      const masterClass = await ensureMasterClass(rawClass, programRaw, institutionId);
      const resolvedClass = masterClass ? masterClass.name : rawClass;
      const resolvedClassId = masterClass ? masterClass.id : null;
      if (resolvedClassId) {
        touchedClasses.set(resolvedClassId, resolvedClass);
      }

      const statusVal = ['Active', 'At Risk', 'Inactive'].includes(String(r.status || ''))
        ? String(r.status)
        : 'Active';

      const [existingLearner]: any = await pool.query(
        'SELECT id, learner_id, class_id, class_name FROM learners WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = LOWER(?) LIMIT 1',
        [institutionId, email]
      );

      let dbId: number;
      let finalLearnerId: string;
      if (existingLearner.length > 0) {
        dbId = existingLearner[0].id;
        finalLearnerId =
          existingLearner[0].learner_id ||
          (await generateUniqueLearnerId(institutionId, r.learnerId));
        if (existingLearner[0].class_id) {
          touchedClasses.set(
            Number(existingLearner[0].class_id),
            String(existingLearner[0].class_name || '')
          );
        }
        await pool.query(
          'UPDATE learners SET name = ?, program = ?, class_id = ?, class_name = ?, status = ? WHERE id = ?',
          [name, programRaw, resolvedClassId, resolvedClass, statusVal, dbId]
        );
      } else {
        finalLearnerId = await generateUniqueLearnerId(institutionId, r.learnerId);
        const [ins]: any = await pool.query(
          `INSERT INTO learners (learner_id, name, email, avatar, program, class_id, class_name, progress, attendance, avg_score, status, join_date, institution_id)
           VALUES (?, ?, ?, NULL, ?, ?, ?, 0, 0, 0, ?, CURDATE(), ?)`,
          [finalLearnerId, name, email, programRaw, resolvedClassId, resolvedClass, statusVal, institutionId]
        );
        dbId = ins.insertId;
      }

      await pool.query(
        `INSERT INTO teacher_students
         (student_id_code, name, email, avatar, class_code, program, attendance_rate, average_score, completed_tasks, total_tasks, last_active, status, institution_id)
         VALUES (?, ?, ?, NULL, ?, ?, 0, 0, 0, 0, 'Never logged in', ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           class_code = VALUES(class_code),
           program = VALUES(program),
           status = VALUES(status)`,
        [
          finalLearnerId,
          name,
          email,
          resolvedClass,
          programRaw,
          statusVal === 'At Risk' ? 'At Risk' : 'Active',
          institutionId,
        ]
      );

      // Ensure student user account exists for login & 2-way status sync
      const isActiveFlag = statusVal === 'Inactive' ? 0 : 1;
      if (existingUserRows.length > 0) {
        await pool.query('UPDATE users SET is_active = ?, name = ? WHERE id = ?', [
          isActiveFlag,
          name,
          existingUserRows[0].id,
        ]);
      } else {
        await pool.query(
          `INSERT INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
           VALUES (?, ?, ?, 'student', NULL, ?, ?)`,
          [name, email, defaultPasswordHash, institutionId, isActiveFlag]
        );
        newAccountsCreated++;
      }

      createdLearners.push({
        id: String(dbId),
        learnerId: finalLearnerId,
        name,
        email,
        program: programRaw,
        className: resolvedClass,
        status: statusVal,
      });

      // Aggregate payment group
      const [progRows]: any = await pool.query(
        `SELECT code, name, price, discount_price, currency FROM programs
         WHERE institution_id = ? AND (LOWER(name) = LOWER(?) OR UPPER(code) = UPPER(?) OR LOWER(?) LIKE CONCAT('%', LOWER(code), '%'))
         LIMIT 1`,
        [institutionId, programRaw, programRaw, programRaw]
      );
      const matchedProg = progRows[0];
      const pCode =
        matchedProg?.code ||
        (programRaw.toUpperCase().includes('GLORY')
          ? 'GLORY'
          : programRaw.toUpperCase().includes('TRIUMPH')
            ? 'TRIUMPH'
            : programRaw.toUpperCase().includes('EXCLUSIVE')
              ? 'EXCLUSIVE'
              : programRaw.toUpperCase().includes('SHINE')
                ? 'SHINE'
                : programRaw.slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, ''));
      const pName = matchedProg?.name || programRaw;
      const unitPrice =
        matchedProg?.discount_price !== null && matchedProg?.discount_price !== undefined
          ? Number(matchedProg.discount_price)
          : Number(matchedProg?.price ?? 0);
      const currency = matchedProg?.currency || 'IDR';
      const groupKey = `${pCode}::${resolvedClass.toLowerCase()}`;
      const existingGroup = batchGroups.get(groupKey);
      if (existingGroup) {
        existingGroup.count += 1;
      } else {
        batchGroups.set(groupKey, {
          programCode: pCode,
          programName: pName,
          className: resolvedClass,
          count: 1,
          unitPrice,
          currency,
        });
      }
    }

    for (const [cid, cname] of touchedClasses.entries()) {
      await syncClassEnrolledCount(cid, cname, institutionId);
    }

    // Create or update 1 aggregate Pending payment per (programCode, className).
    // student_count = actual learners in that class+program (never accumulate on re-import).
    for (const grp of batchGroups.values()) {
      const [classCountRows]: any = await pool.query(
        `SELECT COUNT(*) AS total FROM learners
         WHERE institution_id = ?
           AND LOWER(TRIM(class_name)) = LOWER(TRIM(?))
           AND (
             UPPER(program) LIKE CONCAT('%', UPPER(?), '%')
             OR UPPER(SUBSTRING_INDEX(program, ' ', 1)) = UPPER(?)
           )`,
        [institutionId, grp.className, grp.programCode, grp.programCode]
      );
      const actualCount = Math.max(
        1,
        Number(classCountRows[0]?.total || 0) || grp.count
      );
      const nextAmount = grp.unitPrice * actualCount;

      const [existingPending]: any = await pool.query(
        `SELECT id FROM program_payments
         WHERE institution_id = ? AND program_code = ? AND LOWER(class_name) = LOWER(?) AND status = 'Pending'
         LIMIT 1`,
        [institutionId, grp.programCode, grp.className]
      );
      if (existingPending.length > 0) {
        await pool.query(
          `UPDATE program_payments
           SET student_count = ?, amount = ?, student_name = ?, payment_proof_note = ?
           WHERE id = ?`,
          [
            actualCount,
            nextAmount,
            `Batch ${grp.className} (${actualCount} siswa)`,
            `Imported by ${actor} (${actualCount} siswa)`,
            existingPending[0].id,
          ]
        );
      } else {
        await pool.query(
          `INSERT INTO program_payments
           (student_email, student_name, program_code, program_name, class_name, student_count, amount, currency, payment_method, payment_proof_note, status, institution_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Bank Transfer', ?, 'Pending', ?)`,
          [
            `batch-${grp.className.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@campus.local`,
            `Batch ${grp.className} (${actualCount} siswa)`,
            grp.programCode,
            grp.programName,
            grp.className,
            actualCount,
            nextAmount,
            grp.currency,
            `Imported by ${actor} (${actualCount} siswa)`,
            institutionId,
          ]
        );
      }
    }

    await auditService.record({
      action: 'CREATE',
      resource: 'LEARNERS',
      details: `Bulk imported ${createdLearners.length} learners across ${batchGroups.size} class batch(es)`,
      userName: actor,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          imported: createdLearners.length,
          skipped,
          batches: batchGroups.size,
          learners: createdLearners,
          ...(newAccountsCreated > 0 ? { tempPassword: batchTempPassword } : {}),
        },
        `Imported ${createdLearners.length} learners`
      )
    );
  }),

  resetLearnerPassword: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const hasExplicitInst = Boolean(
      req.query?.institutionId ?? req.body?.institutionId ?? req.headers['x-institution-id']
    );
    let institutionId = resolveInstitutionId(req);
    const { email, name, newPassword } = req.body || {};
    if (!email || !String(email).includes('@')) {
      res.status(400).json({ success: false, message: 'Valid learner email is required' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const defaultSystemResetPassword =
      String(process.env.DEFAULT_LEARNER_PASSWORD || 'elingway123').trim() || 'elingway123';
    const customPassword = typeof newPassword === 'string' ? newPassword.trim() : '';
    const tempPassword = customPassword || defaultSystemResetPassword;
    if (tempPassword.length < 6 || tempPassword.length > 128) {
      res.status(400).json({ success: false, message: 'Password must be between 6 and 128 characters' });
      return;
    }
    const hash = await bcrypt.hash(tempPassword, 12);
    const actor = req.user?.name || 'Admin';

    const [existing]: any = await pool.query(
      'SELECT id, role, COALESCE(institution_id, 1) AS institution_id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [cleanEmail]
    );

    if (isSuperadmin && !hasExplicitInst) {
      if (existing.length > 0 && existing[0].role === 'student') {
        institutionId = Number(existing[0].institution_id || 1) || 1;
      } else {
        const [learnerInst]: any = await pool.query(
          'SELECT COALESCE(institution_id, 1) AS institution_id FROM learners WHERE LOWER(email) = ? LIMIT 1',
          [cleanEmail]
        );
        if (learnerInst.length > 0) {
          institutionId = Number(learnerInst[0].institution_id || 1) || 1;
        }
      }
    }

    if (existing.length > 0) {
      const targetUser = existing[0];
      if (targetUser.role !== 'student' || Number(targetUser.institution_id) !== institutionId) {
        throw ApiError.forbidden('You can only reset passwords for student accounts within the target institution.');
      }
      await pool.query(
        'UPDATE users SET password_hash = ?, token_version = COALESCE(token_version, 0) + 1 WHERE id = ? AND COALESCE(institution_id, 1) = ? AND role = ?',
        [hash, targetUser.id, institutionId, 'student']
      );
      await pool.query(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
        [targetUser.id]
      );
      invalidateTokenVersionCache(Number(targetUser.id));
    } else {
      const [learnerRows]: any = await pool.query(
        'SELECT name FROM learners WHERE LOWER(email) = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
        [cleanEmail, institutionId]
      );
      if (learnerRows.length === 0) {
        throw ApiError.notFound('Learner account not found in this institution.');
      }
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
         VALUES (?, ?, ?, 'student', NULL, ?, 1)`,
        [String(name || learnerRows[0].name || cleanEmail.split('@')[0]), cleanEmail, hash, institutionId]
      );
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'LEARNERS',
      details: `Reset password for learner ${cleanEmail}`,
      userName: actor,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        { email: cleanEmail, tempPassword, institutionId },
        `Password reset for ${cleanEmail}`
      )
    );
  }),

  // 16. Institution Class Names CRUD — unified onto master `classes` table (single source of truth)
  getInstitutionClasses: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const allClasses = await classService.getAllClasses(institutionId);
    res.json(
      ApiResponse.ok(
        allClasses.map((c: any) => ({
          id: String(c.id),
          name: c.name,
          classCode: c.classCode,
          program: c.program || '',
          description: c.notes || '',
          status: c.status,
          enrolled: c.enrolled,
          capacity: c.capacity,
        }))
      )
    );
  }),

  createInstitutionClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { name, program, description } = req.body || {};
    if (!name || !String(name).trim()) {
      res.status(400).json({ success: false, message: 'Class name is required' });
      return;
    }
    const cleanName = String(name).trim();
    const cleanProgram = String(program || '').trim() || 'General Program';
    const cleanDesc = String(description || '').trim();

    const [existingRows]: any = await pool.query(
      `SELECT id, class_code FROM classes
       WHERE COALESCE(institution_id, 1) = ? AND LOWER(TRIM(name)) = LOWER(?)
       LIMIT 1`,
      [institutionId, cleanName]
    );

    if (existingRows.length > 0) {
      const existingId = Number(existingRows[0].id);
      await pool.query(
        'UPDATE classes SET program = ?, notes = ? WHERE id = ? AND COALESCE(institution_id, 1) = ?',
        [cleanProgram, cleanDesc || null, existingId, institutionId]
      );
      res.status(201).json(
        ApiResponse.created(
          {
            id: String(existingId),
            classCode: existingRows[0].class_code || `CLS-${existingId}`,
            name: cleanName,
            program: cleanProgram,
            description: cleanDesc,
          },
          'Class saved'
        )
      );
      return;
    }

    const [result]: any = await pool.query(
      `INSERT INTO classes
         (name, program, tutor, schedule_day, schedule_time, mode, enrolled, capacity, status, notes, institution_id)
       VALUES (?, ?, 'Pending Assignment', 'TBA', 'TBA', 'Online', 0, 25, 'Scheduled', ?, ?)`,
      [cleanName, cleanProgram, cleanDesc || null, institutionId]
    );
    const classCode = `CLS-${result.insertId}`;
    await pool.query('UPDATE classes SET class_code = ? WHERE id = ?', [classCode, result.insertId]);

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          classCode,
          name: cleanName,
          program: cleanProgram,
          description: cleanDesc,
        },
        'Class created in master classes table'
      )
    );
  }),

  updateInstitutionClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const id = Number(req.params.id);
    const { name, program, description } = req.body || {};
    if (!Number.isFinite(id) || id <= 0 || !name || !String(name).trim()) {
      res.status(400).json({ success: false, message: 'Valid id and class name are required' });
      return;
    }
    const author = req.user?.name || 'Admin';
    const updated = await classService.updateClass(
      String(id),
      {
        name: String(name).trim(),
        program: String(program || '').trim() || undefined,
        notes: String(description || '').trim(),
      },
      author,
      institutionId
    );
    res.json(ApiResponse.ok({ id: updated.id, name: updated.name }, 'Class updated'));
  }),

  deleteInstitutionClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid class id' });
      return;
    }
    const author = req.user?.name || 'Admin';
    await classService.deleteClass(String(id), author, institutionId);
    res.json(ApiResponse.ok({ id: String(id) }, 'Class deleted'));
  }),

  getLearnerReports: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const rawInst = req.query.institutionId ? Number(req.query.institutionId) : undefined;
    const institutionId = isSuperadmin
      ? rawInst && Number.isFinite(rawInst) && rawInst > 0
        ? rawInst
        : undefined
      : resolveInstitutionId(req);
    const program = typeof req.query.program === 'string' ? req.query.program : undefined;
    const className = typeof req.query.className === 'string' ? req.query.className : undefined;
    const data = await reportCertificateService.buildLearnerReports({
      institutionId,
      program,
      className,
    });
    res.json(ApiResponse.ok(data, 'Learner report analytics retrieved'));
  }),

  listIssuedCertificates: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const rawInst = req.query.institutionId ? Number(req.query.institutionId) : undefined;
    const institutionId = isSuperadmin
      ? rawInst && Number.isFinite(rawInst) && rawInst > 0
        ? rawInst
        : undefined
      : resolveInstitutionId(req);
    const items = await reportCertificateService.listIssuedDocuments({ institutionId });
    res.json(ApiResponse.ok(items, 'Issued certificates retrieved'));
  }),

  issueCertificate: asyncHandler(async (req: Request, res: Response) => {
    const isSuperadmin = req.user?.role === 'superadmin';
    const institutionId = isSuperadmin
      ? req.body.institutionId
        ? Number(req.body.institutionId)
        : undefined
      : resolveInstitutionId(req);
    const issued = await reportCertificateService.issueDocument({
      studentEmail: req.body.studentEmail,
      documentType: req.body.documentType || 'certificate',
      periodLabel: req.body.periodLabel,
      tutorNote: req.body.tutorNote,
      overrideEligibility: Boolean(req.body.overrideEligibility),
      issuedBy: req.user?.name || 'Administrator',
      institutionId,
    });
    res.status(201).json(ApiResponse.created(issued, 'Official document issued'));
  }),

  revokeCertificate: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      throw ApiError.badRequest('Invalid certificate id');
    }
    const institutionId =
      req.user?.role === 'superadmin' ? undefined : resolveInstitutionId(req);
    const updated = await reportCertificateService.revokeDocument(
      id,
      req.body.reason,
      institutionId
    );
    res.json(ApiResponse.ok(updated, 'Certificate revoked'));
  }),

  updateCertificateBranding: asyncHandler(async (req: Request, res: Response) => {
    const institutionId =
      req.user?.role === 'superadmin' && req.body.institutionId
        ? Number(req.body.institutionId)
        : resolveInstitutionId(req);
    const branding = await reportCertificateService.updateInstitutionBranding(institutionId, {
      logoUrl: req.body.logoUrl,
      directorName: req.body.directorName,
      directorTitle: req.body.directorTitle,
      elingwaySignatoryName: req.body.elingwaySignatoryName,
      elingwaySignatoryTitle: req.body.elingwaySignatoryTitle,
    });
    res.json(ApiResponse.ok(branding, 'Institution report & certificate branding updated'));
  }),
};
