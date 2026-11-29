import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { overviewService } from '../services/overviewService.ts';
import { learnerService } from '../services/learnerService.ts';
import { classService } from '../services/classService.ts';
import { courseService } from '../services/courseService.ts';
import { buildAnalyticsSummary, buildGradeReport, gradeReportToCsv } from '../services/gradeReportService.ts';

function resolveInstitutionId(req: Request): number {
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

export const adminController = {
  // --- 1. OVERVIEW & PROGRAMS ---
  getOverview: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const data = await overviewService.getDashboardData(institutionId);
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
    const { code, name, period, learners, status, progress, tag, badgeBg, description } = req.body;
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [code || 'NEW', name, period, learners || 0, status || 'Active', progress || 0, tag, badgeBg || 'emerald', description, institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'PROGRAMS',
      details: `Created program '${name}' (${code})`,
      userName: author,
      institutionId,
    });

    res.status(201).json(ApiResponse.created({ id: result.insertId, ...req.body }, 'Program created successfully'));
  }),

  updateProgram: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const { code, name, period, learners, status, progress, tag, badgeBg, description } = req.body;
    const author = req.user?.name || 'Admin';

    const [existing]: any = await pool.query('SELECT * FROM programs WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (existing.length === 0) throw ApiError.notFound('Program not found');

    await pool.query(
      `UPDATE programs SET code = COALESCE(?, code), name = COALESCE(?, name), period = COALESCE(?, period),
       learners = COALESCE(?, learners), status = COALESCE(?, status), progress = COALESCE(?, progress),
       tag = COALESCE(?, tag), badge_bg = COALESCE(?, badge_bg), description = COALESCE(?, description)
       WHERE id = ? AND institution_id = ?`,
      [code, name, period, learners, status, progress, tag, badgeBg, description, id, institutionId]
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
    res.status(201).json(ApiResponse.created(course, 'Course created and submitted for Superadmin approval'));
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
  getLearners: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const result = await learnerService.getLearners(req.query, institutionId);
    res.json(ApiResponse.ok(result.learners, 'Learners retrieved successfully', result.meta));
  }),

  createLearner: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const learner = await learnerService.createLearner(req.body, author, institutionId);
    res.status(201).json(ApiResponse.created(learner, 'Learner created successfully'));
  }),

  updateLearner: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const updated = await learnerService.updateLearner(req.params.id, req.body, author, institutionId);
    res.json(ApiResponse.ok(updated, 'Learner updated successfully'));
  }),

  deleteLearner: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const result = await learnerService.deleteLearner(req.params.id, author, institutionId);
    res.json(ApiResponse.ok(result, 'Learner deleted successfully'));
  }),

  bulkAssignLearners: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { learnerIds, targetClass } = req.body;
    const author = req.user?.name || 'Admin';
    const result = await learnerService.bulkAssign(learnerIds, targetClass, author, institutionId);
    res.json(ApiResponse.ok(result, `Learners assigned to ${targetClass}`));
  }),

  exportLearnersCsv: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const csvData = await learnerService.exportCsv(institutionId);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="learners-export.csv"');
    res.send(csvData);
  }),

  // --- 4. TUTORS ---
  getTutors: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM tutors WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const tutors = rows.map((t: any) => ({
      id: String(t.id),
      tutorId: t.tutor_id,
      name: t.name,
      email: t.email,
      avatar: t.avatar,
      phone: t.phone,
      specialization: t.specialization,
      assignedClasses: t.assigned_classes,
      activeLearners: t.active_learners,
      rating: Number(t.rating),
      hoursTaught: t.hours_taught,
      status: t.status,
    }));
    res.json(ApiResponse.ok(tutors, 'Tutors retrieved successfully'));
  }),

  createTutor: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { tutorId, name, email, avatar, phone, specialization, status } = req.body;
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO tutors (tutor_id, name, email, avatar, phone, specialization, assigned_classes, active_learners, rating, hours_taught, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, 5.0, 0, ?, ?)`,
      [tutorId || `TUT-${Math.floor(100 + Math.random() * 900)}`, name, email, avatar || '/image/avatar-tutor-1.png', phone, specialization, status || 'Active', institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'TUTORS',
      details: `Created tutor ${name}`,
      userName: author,
      institutionId,
    });

    res.status(201).json(ApiResponse.created({ id: result.insertId, ...req.body }, 'Tutor created successfully'));
  }),

  updateTutorStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const { status } = req.body;
    await pool.query(
      'UPDATE tutors SET status = ? WHERE id = ? AND institution_id = ?',
      [status, req.params.id, institutionId]
    );
    await auditService.record({
      action: 'UPDATE',
      resource: 'TUTORS',
      details: `Updated tutor ID ${req.params.id} status to ${status}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, status }, 'Tutor status updated successfully'));
  }),

  deleteTutor: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    await pool.query('DELETE FROM tutors WHERE id = ? AND institution_id = ?', [req.params.id, institutionId]);
    await auditService.record({
      action: 'DELETE',
      resource: 'TUTORS',
      details: `Deleted tutor ID ${req.params.id}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Tutor removed successfully'));
  }),

  assignTutorToClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorId = Number(req.params.id);
    const { classId, className, note } = req.body || {};
    const author = req.user?.name || 'Superadmin';

    if (!tutorId) {
      throw new ApiError(400, 'Invalid tutor ID');
    }

    const [tutorRows]: any = await pool.query(
      'SELECT id, name, avatar FROM tutors WHERE id = ? AND institution_id = ? LIMIT 1',
      [tutorId, institutionId]
    );
    if (!tutorRows.length) {
      throw new ApiError(404, 'Tutor not found');
    }
    const tutor = tutorRows[0];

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
    const institutionId = resolveInstitutionId(req);
    const classes = await classService.getAllClasses(institutionId);
    res.json(ApiResponse.ok(classes, 'Classes retrieved successfully'));
  }),

  getClassSchedulingOptions: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);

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

    const startHoursSet = new Set<number>();
    const durationsSet = new Set<number>();
    const roomsSet = new Set<string>();
    const skillsSet = new Set<string>();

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

    // Keep system defaults as fallback so empty DB still has usable inputs.
    if (startHoursSet.size === 0) [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].forEach((h) => startHoursSet.add(h));
    if (durationsSet.size === 0) [45, 60, 90, 120].forEach((d) => durationsSet.add(d));
    if (roomsSet.size === 0) ['Elingway Live Room A'].forEach((r) => roomsSet.add(r));
    if (skillsSet.size === 0) ['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'].forEach((s) => skillsSet.add(s));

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
    const { className, program, tutor, pattern, timeRange } = req.body;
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
    await pool.query(
      'UPDATE recurring_class_rules SET active = NOT active WHERE id = ? AND institution_id = ?',
      [id, institutionId]
    );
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
    const { title, type, program, className, dueDate, totalSubmissions, status } = req.body;
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO assessments (title, type, program, class_name, due_date, submissions, total_submissions, avg_score, status, institution_id)
       VALUES (?, ?, ?, ?, ?, 0, ?, NULL, ?, ?)`,
      [title, type || 'Quiz', program, className, dueDate, totalSubmissions || 20, status || 'Scheduled', institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'ASSESSMENTS',
      details: `Created assessment: ${title} (${type})`,
      userName: author,
      institutionId,
    });

    res.status(201).json(ApiResponse.created({ id: result.insertId, ...req.body }, 'Assessment created successfully'));
  }),

  updateAssessmentStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const { status, dueDate } = req.body;
    if (dueDate) {
      await pool.query(
        'UPDATE assessments SET status = ?, due_date = ? WHERE id = ? AND institution_id = ?',
        [status, dueDate, req.params.id, institutionId]
      );
    } else {
      await pool.query(
        'UPDATE assessments SET status = ? WHERE id = ? AND institution_id = ?',
        [status, req.params.id, institutionId]
      );
    }
    await auditService.record({
      action: 'UPDATE',
      resource: 'ASSESSMENTS',
      details: `Updated assessment ID ${req.params.id} status to ${status}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, status, dueDate }, 'Assessment status updated successfully'));
  }),

  deleteAssessment: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    await pool.query('DELETE FROM assessments WHERE id = ? AND institution_id = ?', [req.params.id, institutionId]);
    await auditService.record({
      action: 'DELETE',
      resource: 'ASSESSMENTS',
      details: `Deleted assessment ID ${req.params.id}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Assessment deleted successfully'));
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
  getSmfLive: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);

    const [quizRows]: any = await pool.query(
      'SELECT score FROM student_quiz_attempts WHERE institution_id = ?',
      [institutionId]
    );
    const [examRows]: any = await pool.query(
      "SELECT total_score FROM student_exam_drafts WHERE institution_id = ? AND status = 'submitted'",
      [institutionId]
    );
    const [subRows]: any = await pool.query(
      'SELECT current_score FROM student_submissions WHERE institution_id = ? AND current_score IS NOT NULL',
      [institutionId]
    );
    const [surveyRows]: any = await pool.query(
      'SELECT id, student_name, student_email, program_code, instrument, scores_json, reflection_note, created_at FROM smf_survey_responses WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      [institutionId]
    );
    const [learnerRows]: any = await pool.query(
      'SELECT id, learner_id, name, email, program, class_name, progress, status FROM learners WHERE institution_id = ? ORDER BY progress ASC LIMIT 100',
      [institutionId]
    );

    const avg = (nums: number[]) =>
      nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : 0;

    const quizPct = avg(quizRows.map((r: any) => Number(r.score || 0)).filter((n: number) => n > 0));
    const testPct = avg(examRows.map((r: any) => Number(r.total_score || 0)).filter((n: number) => n > 0));
    const assignPct = avg(subRows.map((r: any) => Number(r.current_score || 0)).filter((n: number) => n > 0));
    const moelasScore = Number((((quizPct + testPct + assignPct) / 300) * 5).toFixed(1));

    const fuspoelRows = surveyRows.filter((r: any) => r.instrument === 'FUSPOEL');
    const oselRows = surveyRows.filter((r: any) => r.instrument === 'OSEL_OSE');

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

    const atRiskLearners = learnerRows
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
      `SELECT id, student_name, class_code, task_title
       FROM student_submissions
       WHERE institution_id = ? AND status = 'Pending'
       ORDER BY id DESC LIMIT 12`,
      [institutionId]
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
            recordsCount: quizRows.length + examRows.length + subRows.length,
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
          recentReflections: surveyRows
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
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM announcements WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      [institutionId]
    );
    const announcements = rows.map((a: any) => ({
      id: String(a.id),
      title: a.title,
      content: a.content,
      audience: a.audience,
      type: a.type,
      status: a.status,
      publishDate: a.publish_date,
      viewsCount: a.views_count,
    }));
    res.json(ApiResponse.ok(announcements, 'Announcements retrieved'));
  }),

  createAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, content, audience, type, status, publishDate } = req.body;
    const author = req.user?.name || 'Admin';
    const [result]: any = await pool.query(
      `INSERT INTO announcements (title, content, audience, type, status, publish_date, views_count, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      [title, content, audience || 'All Users', type || 'General', status || 'Published', publishDate || new Date().toLocaleString(), institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'ANNOUNCEMENTS',
      details: `Published announcement '${title}' to ${audience || 'All Users'}`,
      userName: author,
      institutionId,
    });

    res.status(201).json(ApiResponse.created({ id: result.insertId, ...req.body }, 'Announcement published successfully'));
  }),

  updateAnnouncementStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    const { status } = req.body;
    await pool.query(
      'UPDATE announcements SET status = ? WHERE id = ? AND institution_id = ?',
      [status, req.params.id, institutionId]
    );
    await auditService.record({
      action: 'UPDATE',
      resource: 'ANNOUNCEMENTS',
      details: `Updated announcement ID ${req.params.id} status to ${status}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id, status }, 'Announcement status updated successfully'));
  }),

  deleteAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const author = req.user?.name || 'Admin';
    await pool.query('DELETE FROM announcements WHERE id = ? AND institution_id = ?', [req.params.id, institutionId]);
    await auditService.record({
      action: 'DELETE',
      resource: 'ANNOUNCEMENTS',
      details: `Deleted announcement ID ${req.params.id}`,
      userName: author,
      institutionId,
    });
    res.json(ApiResponse.ok({ id: req.params.id }, 'Announcement removed'));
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
    const author = req.user?.name || 'Admin';
    const dbRole = String(role || '').toLowerCase().includes('manager') ? 'program_manager' : 'admin';
    const tempHash = await bcrypt.hash(String(password), 10);

    const [result]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role)`,
      [name, email, tempHash, dbRole, institutionId]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'USERS',
      details: `Invited admin user ${name} (${email}) as ${role}`,
      userName: author,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId || Date.now()),
          name,
          email,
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
    const { batchClassName, rows } = req.body || {};
    const actor = req.user?.name || 'Admin';

    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ success: false, message: 'rows array is required' });
      return;
    }

    const defaultPasswordHash = await bcrypt.hash('student123', 10);
    const createdLearners: any[] = [];
    let skipped = 0;

    // Group counts by (programCode, className) for 1 aggregate payment per class
    const batchGroups = new Map<
      string,
      { programCode: string; programName: string; className: string; count: number; unitPrice: number; currency: string }
    >();

    for (let i = 0; i < rows.length && i < 500; i++) {
      const r = rows[i] || {};
      const name = String(r.name || '').trim();
      const email = String(r.email || '').trim().toLowerCase();
      if (!name || !email || !email.includes('@')) {
        skipped++;
        continue;
      }

      const programRaw = String(r.program || 'GLORY Program').trim();
      const resolvedClass =
        String(r.batchClassName || batchClassName || r.classCode || 'Unassigned').trim() || 'Unassigned';
      const statusVal = ['Active', 'At Risk', 'Inactive'].includes(String(r.status || ''))
        ? String(r.status)
        : 'Active';
      const learnerId =
        String(r.learnerId || '').trim() ||
        `USH24-${Math.floor(100 + Math.random() * 900)}${i}`;

      const [existingLearner]: any = await pool.query(
        'SELECT id, learner_id FROM learners WHERE institution_id = ? AND LOWER(email) = LOWER(?) LIMIT 1',
        [institutionId, email]
      );

      let dbId: number;
      let finalLearnerId = learnerId;
      if (existingLearner.length > 0) {
        dbId = existingLearner[0].id;
        finalLearnerId = existingLearner[0].learner_id || learnerId;
        await pool.query(
          'UPDATE learners SET name = ?, program = ?, class_name = ?, status = ? WHERE id = ?',
          [name, programRaw, resolvedClass, statusVal, dbId]
        );
      } else {
        const [ins]: any = await pool.query(
          `INSERT INTO learners (learner_id, name, email, avatar, program, class_name, progress, attendance, avg_score, status, join_date, institution_id)
           VALUES (?, ?, ?, '/image/avatar-rina.png', ?, ?, 0, 100, 0, ?, CURDATE(), ?)`,
          [finalLearnerId, name, email, programRaw, resolvedClass, statusVal, institutionId]
        );
        dbId = ins.insertId;
      }

      await pool.query(
        `INSERT INTO teacher_students
         (student_id_code, name, email, avatar, class_code, program, attendance_rate, average_score, completed_tasks, total_tasks, last_active, status, institution_id)
         VALUES (?, ?, ?, '/image/avatar-rina.png', ?, ?, 100, 0, 0, 12, 'Baru saja', ?, ?)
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

      // Ensure student user account exists for login & password reset
      await pool.query(
        `INSERT IGNORE INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
         VALUES (?, ?, ?, 'student', '/image/avatar-rina.png', ?, 1)`,
        [name, email, defaultPasswordHash, institutionId]
      );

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
        },
        `Imported ${createdLearners.length} learners`
      )
    );
  }),

  resetLearnerPassword: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { email, name, newPassword } = req.body || {};
    if (!email || !String(email).includes('@')) {
      res.status(400).json({ success: false, message: 'Valid learner email is required' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const tempPassword = String(newPassword || 'student123').trim() || 'student123';
    const hash = await bcrypt.hash(tempPassword, 10);
    const actor = req.user?.name || 'Admin';

    const [existing]: any = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [cleanEmail]
    );
    if (existing.length > 0) {
      await pool.query(
        'UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?',
        [hash, existing[0].id]
      );
    } else {
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
         VALUES (?, ?, ?, 'student', '/image/avatar-rina.png', ?, 1)`,
        [String(name || cleanEmail.split('@')[0]), cleanEmail, hash, institutionId]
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
        { email: cleanEmail, tempPassword },
        `Password reset for ${cleanEmail}`
      )
    );
  }),

  // 16. Institution Class Names CRUD (for grouping learners & Excel dropdowns)
  getInstitutionClasses: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM institution_classes WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          name: r.name,
          program: r.program || '',
          description: r.description || '',
          createdAt: r.created_at,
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
    const [result]: any = await pool.query(
      `INSERT INTO institution_classes (name, program, description, institution_id)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE program = VALUES(program), description = VALUES(description)`,
      [cleanName, String(program || '').trim(), String(description || '').trim(), institutionId]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId || Date.now()),
          name: cleanName,
          program: String(program || '').trim(),
          description: String(description || '').trim(),
        },
        'Institution class saved'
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
    await pool.query(
      'UPDATE institution_classes SET name = ?, program = ?, description = ? WHERE id = ? AND institution_id = ?',
      [String(name).trim(), String(program || '').trim(), String(description || '').trim(), id, institutionId]
    );
    res.json(ApiResponse.ok({ id: String(id), name: String(name).trim() }, 'Institution class updated'));
  }),

  deleteInstitutionClass: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid class id' });
      return;
    }
    await pool.query('DELETE FROM institution_classes WHERE id = ? AND institution_id = ?', [
      id,
      institutionId,
    ]);
    res.json(ApiResponse.ok({ id: String(id) }, 'Institution class deleted'));
  }),
};
