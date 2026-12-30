import crypto from 'crypto';
import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { buildGradeReport, CORE_SKILLS } from '../services/gradeReportService.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { announcementService } from '../services/announcementService.ts';
import { smfEarlyWarningService } from '../services/smfEarlyWarningService.ts';
import { reportCertificateService } from '../services/reportCertificateService.ts';
import { aiTutorService } from '../services/aiTutorService.ts';
import {
  AdaptiveSessionState,
  computeNextTier,
  difficultyToTier,
  pickNextAdaptiveQuestion,
  sanitizeAdaptiveQuestion,
  summarizeAdaptiveHistory,
  tierToWeight,
} from '../services/adaptiveCatService.ts';

function resolveStudentIdentity(req: Request) {
  return {
    email: req.user?.email || 'rina@student.ush.ac.id',
    name: req.user?.name || 'Rina Wijaya',
    institutionId: req.user?.institutionId || 1,
  };
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let state = (seed >>> 0) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function isoFromDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function asCalendarIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return isoFromDate(value);
  return parseLooseDate(String(value));
}

const CALENDAR_MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

function parseLooseDate(value: string): string | null {
  const iso = value.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const named = value.match(/\b([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})\b/);
  if (named) {
    const month = CALENDAR_MONTHS[named[1].slice(0, 3).toLowerCase()];
    if (month == null) return null;
    const day = Number(named[2]);
    const year = Number(named[3]);
    const date = new Date(year, month, day);
    if (date.getMonth() !== month || date.getDate() !== day) return null;
    return isoFromDate(date);
  }
  return null;
}

const CALENDAR_WEEKDAYS: { index: number; pattern: RegExp }[] = [
  { index: 0, pattern: /\b(mon|monday|senin)\b/i },
  { index: 1, pattern: /\b(tue|tues|tuesday|selasa)\b/i },
  { index: 2, pattern: /\b(wed|wednesday|rabu)\b/i },
  { index: 3, pattern: /\b(thu|thur|thurs|thursday|kamis)\b/i },
  { index: 4, pattern: /\b(fri|friday|jumat|jum['’]?at)\b/i },
  { index: 5, pattern: /\b(sat|saturday|sabtu)\b/i },
  { index: 6, pattern: /\b(sun|sunday|minggu)\b/i },
];

function expandScheduleDates(label: string, scheduleDate: string | null, from: Date, to: Date) {
  const explicit = parseLooseDate(label) || scheduleDate;
  if (explicit) {
    const date = parseIsoDate(explicit);
    return date >= from && date <= to ? [explicit] : [];
  }
  const weekdays = CALENDAR_WEEKDAYS.filter((day) => day.pattern.test(label)).map((day) => day.index);
  if (weekdays.length === 0) return [];
  const dates: string[] = [];
  for (let cursor = new Date(from); cursor <= to; cursor.setDate(cursor.getDate() + 1)) {
    if (weekdays.includes((cursor.getDay() + 6) % 7)) dates.push(isoFromDate(cursor));
  }
  return dates;
}

function formatActivityTime(value: unknown) {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function buildSkillTrend(exams: { updated_at: unknown; skill_breakdown_json: string | null }[]) {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const day = end.getDay();
  end.setDate(end.getDate() + (day === 0 ? -6 : 1 - day));
  const start = new Date(end);
  start.setDate(start.getDate() - 7 * 7);
  const keys = ['grammar', 'vocabulary', 'reading', 'listening', 'speaking', 'writing'] as const;
  const buckets = Array.from({ length: 8 }, () => {
    const sums: Record<string, number> = {};
    const counts: Record<string, number> = {};
    for (const key of keys) {
      sums[key] = 0;
      counts[key] = 0;
    }
    return { sums, counts };
  });

  for (const exam of exams) {
    const when = new Date(exam.updated_at as string);
    if (Number.isNaN(when.getTime()) || !exam.skill_breakdown_json) continue;
    const index = Math.floor((when.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000));
    if (index < 0 || index > 7) continue;
    try {
      const parsed = JSON.parse(exam.skill_breakdown_json);
      for (const [skillName, value] of Object.entries<any>(parsed)) {
        const key = skillName.toLowerCase();
        const possible = Number(value?.possible || 0);
        if (!buckets[index]!.sums[key] && buckets[index]!.sums[key] !== 0) continue;
        if (possible <= 0) continue;
        buckets[index]!.sums[key] += Math.round((Number(value?.earned || 0) / possible) * 100);
        buckets[index]!.counts[key] += 1;
      }
    } catch {
      // Skip a malformed skill breakdown.
    }
  }

  return buckets.map((bucket, index) => {
    const point: Record<string, number | string> = { week: `W${index + 1}` };
    for (const key of keys) {
      point[key] = bucket.counts[key] ? Math.round(bucket.sums[key]! / bucket.counts[key]!) : 0;
    }
    return point;
  });
}

function streakFromDates(values: unknown[]) {
  const days = new Set(
    values
      .map((value) => new Date(value as string))
      .filter((date) => !Number.isNaN(date.getTime()))
      .map((date) => date.toISOString().slice(0, 10))
  );
  let streak = 0;
  const cursor = new Date();
  const key = (date: Date) => date.toISOString().slice(0, 10);
  if (!days.has(key(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(key(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const studentController = {
  getDashboard: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);

    const [stepRows]: any = await pool.query(
      'SELECT step_id, status, progress FROM student_learning_progress WHERE student_email = ? AND institution_id = ?',
      [email, institutionId]
    );
    const [subRows]: any = await pool.query(
      `SELECT id, status, current_score FROM student_submissions WHERE institution_id = ? AND student_email = ?`,
      [institutionId, email]
    );
    const [scheduleRows]: any = await pool.query(
      'SELECT * FROM teaching_schedules WHERE institution_id = ? ORDER BY id ASC LIMIT 3',
      [institutionId]
    );

    const totalActivities = Math.max(stepRows.length, 8);
    const completedSteps = stepRows.filter((s: any) => s.status === 'Completed').length;
    const inProgressSteps = stepRows.filter((s: any) => s.status === 'In Progress').length;
    const gradedRows = subRows.filter((s: any) => s.status === 'Graded' && s.current_score !== null);
    const gradedCount = gradedRows.length;
    const pendingCount = subRows.filter((s: any) => s.status === 'Pending').length;

    const avgGradedScore =
      gradedCount > 0
        ? Math.round(gradedRows.reduce((acc: number, cur: any) => acc + Number(cur.current_score), 0) / gradedCount)
        : 0;

    const completedUnits = Math.min(totalActivities, completedSteps);
    const overallPercentage = Math.min(
      100,
      Math.round(((completedUnits + inProgressSteps * 0.4) / totalActivities) * 100)
    );

    res.json(
      ApiResponse.ok(
        {
          metrics: {
            completedActivities: completedUnits,
            totalActivities,
            overallPercentage,
            averageScore: avgGradedScore,
            gradedCount,
            pendingCount,
          },
          upcomingSchedules: scheduleRows.map((s: any) => ({
            id: String(s.id),
            classCode: s.class_code,
            className: s.class_name,
            topic: s.topic,
            time: s.time_slot,
            day: s.day_label,
          })),
        },
        'Student dashboard metrics retrieved'
      )
    );
  }),

  getLearningProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      'SELECT step_id, status, progress FROM student_learning_progress WHERE student_email = ? AND institution_id = ? ORDER BY step_id ASC',
      [email, institutionId]
    );

    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          stepId: Number(r.step_id),
          status: r.status,
          progress: Number(r.progress),
        })),
        'Learning progress retrieved'
      )
    );
  }),

  updateStepProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const stepId = Number(req.params.stepId);
    const { status, progress } = req.body;

    await pool.query(
      `INSERT INTO student_learning_progress (student_email, step_id, status, progress, institution_id)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), progress = VALUES(progress)`,
      [email, stepId, status, progress, institutionId]
    );

    const [aggRows]: any = await pool.query(
      `SELECT ROUND(AVG(progress)) as avgProg,
              SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completedCount
       FROM student_learning_progress
       WHERE institution_id = ? AND student_email = ?`,
      [institutionId, email]
    );
    const avgProg = Number(aggRows[0]?.avgProg ?? progress);
    const completedCount = Number(aggRows[0]?.completedCount ?? 0);

    await pool.query(
      'UPDATE learners SET progress = ? WHERE institution_id = ? AND email = ?',
      [avgProg, institutionId, email]
    );
    await pool.query(
      'UPDATE teacher_students SET completed_tasks = GREATEST(completed_tasks, ?) WHERE institution_id = ? AND email = ?',
      [completedCount, institutionId, email]
    );

    res.json(
      ApiResponse.ok(
        { stepId, status, progress, overallProgress: avgProg },
        'Step progress saved to database'
      )
    );
  }),

  getSubmissions: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      `SELECT * FROM student_submissions
       WHERE institution_id = ? AND student_email = ?
       ORDER BY id DESC LIMIT 200`,
      [institutionId, email]
    );

    const mapped = rows.map((sub: any) => {
      let rubricScores: Record<string, number> | undefined;
      if (sub.rubric_scores_json) {
        try {
          rubricScores = JSON.parse(sub.rubric_scores_json);
        } catch {}
      }
      return {
        id: String(sub.id),
        studentName: sub.student_name,
        studentEmail: sub.student_email,
        studentAvatar: sub.student_avatar,
        studentId: sub.student_id_code,
        classCode: sub.class_code,
        taskTitle: sub.task_title,
        taskType: sub.task_type,
        submittedAt: sub.submitted_at_label,
        status: sub.status,
        currentScore: sub.current_score !== null ? Number(sub.current_score) : undefined,
        maxScore: sub.max_score,
        notes: sub.notes || undefined,
        directAnswer: sub.direct_answer || undefined,
        groupId: sub.group_id ? Number(sub.group_id) : undefined,
        groupName: sub.group_name || undefined,
        rubricId: sub.rubric_id ? Number(sub.rubric_id) : undefined,
        rubricScores,
        examSectionId: sub.exam_section_id ? String(sub.exam_section_id) : undefined,
        fileAttachment: sub.file_attachment || undefined,
        fileId: sub.file_id || undefined,
        gradedBy: sub.graded_by || undefined,
        aiFeedbackStatus: sub.ai_feedback_status || 'none',
      };
    });

    res.json(ApiResponse.ok(mapped, 'Student submissions retrieved'));
  }),

  submitAssignment: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const { taskTitle, classCode, taskType, fileAttachment, directAnswer, groupId, groupName, notes, fileId } = req.body;

    if (fileId) {
      const [fileRows]: any = await pool.query(
        'SELECT id, uploaded_by_user_id, uploaded_by_email FROM uploaded_files WHERE id = ? AND institution_id = ? LIMIT 1',
        [fileId, institutionId]
      );
      if (fileRows.length === 0) {
        throw ApiError.notFound('Uploaded attachment file not found');
      }
      const f = fileRows[0];
      if (req.user?.role === 'student') {
        const sameId =
          f.uploaded_by_user_id !== null &&
          f.uploaded_by_user_id !== undefined &&
          Number(f.uploaded_by_user_id) === Number(req.user.id);
        const sameEmail =
          f.uploaded_by_email &&
          String(f.uploaded_by_email).toLowerCase() === String(email).toLowerCase();
        if (!sameId && !sameEmail) {
          throw ApiError.forbidden('You cannot attach another student file.');
        }
      }
    }

    const [rosterRows]: any = await pool.query(
      'SELECT student_id_code, avatar FROM teacher_students WHERE institution_id = ? AND email = ? LIMIT 1',
      [institutionId, email]
    );

    const studentIdCode = rosterRows[0]?.student_id_code || `USH-${req.user?.id || '001'}`;
    const studentAvatar = rosterRows[0]?.avatar || '/image/avatar-rina.png';
    const submittedAtLabel = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

    const [result]: any = await pool.query(
      `INSERT INTO student_submissions
       (student_name, student_email, student_avatar, student_id_code, class_code, task_title, task_type, submitted_at_label, status, max_score, notes, direct_answer, group_id, group_name, file_attachment, file_id, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 100, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        email,
        studentAvatar,
        studentIdCode,
        classCode || 'TOEFL-01',
        taskTitle,
        taskType || 'Individual Assignment',
        submittedAtLabel,
        notes || '',
        directAnswer || null,
        groupId || null,
        groupName || null,
        fileAttachment || (directAnswer ? 'direct-answer.txt' : 'submission.pdf'),
        fileId || null,
        institutionId,
      ]
    );

    const [inserted]: any = await pool.query('SELECT * FROM student_submissions WHERE id = ? LIMIT 1', [result.insertId]);
    const sub = inserted[0];

    await auditService.record({
      userId: req.user?.id,
      userName: name,
      userRole: req.user?.role || 'student',
      action: 'CREATE',
      resource: 'STUDENT_SUBMISSIONS',
      details: `Submitted assignment '${taskTitle}' (${fileAttachment})`,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(sub.id),
          studentName: sub.student_name,
          studentEmail: sub.student_email,
          studentAvatar: sub.student_avatar,
          studentId: sub.student_id_code,
          classCode: sub.class_code,
          taskTitle: sub.task_title,
          taskType: sub.task_type,
          submittedAt: sub.submitted_at_label,
          status: sub.status,
          currentScore: sub.current_score !== null ? Number(sub.current_score) : undefined,
          maxScore: sub.max_score,
          notes: sub.notes || undefined,
          fileAttachment: sub.file_attachment || undefined,
          fileId: sub.file_id || undefined,
        },
        'Assignment submitted successfully'
      )
    );
  }),

  getQuizProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const { quizKey } = req.params;

    const [rows]: any = await pool.query(
      'SELECT * FROM student_quiz_attempts WHERE student_email = ? AND quiz_key = ? AND institution_id = ? LIMIT 1',
      [email, quizKey, institutionId]
    );

    if (rows.length === 0) {
      return res.json(ApiResponse.ok(null, 'No saved quiz attempt yet'));
    }

    const r = rows[0];
    res.json(
      ApiResponse.ok(
        {
          quizKey: r.quiz_key,
          selectedOption: r.selected_option,
          currentQuestion: Number(r.current_question),
          score: r.score !== null ? Number(r.score) : null,
          attemptsUsed: Number(r.attempts_used),
        },
        'Quiz progress retrieved'
      )
    );
  }),

  saveQuizProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const { quizKey } = req.params;
    const { selectedOption, currentQuestion } = req.body;

    // Server-side authoritative quiz answer grading (never trust client-supplied score or attemptsUsed)
    const SERVER_ANSWER_KEYS: Record<string, string> = {
      'unit3-vocab': 'B',
      'unit3-listening': 'A',
      'unit4-grammar': 'C',
    };
    const expectedKey = SERVER_ANSWER_KEYS[quizKey] || 'B';
    const computedScore = selectedOption
      ? String(selectedOption).toUpperCase() === expectedKey
        ? 100
        : 70
      : null;

    const [existing]: any = await pool.query(
      'SELECT attempts_used FROM student_quiz_attempts WHERE institution_id = ? AND student_email = ? AND quiz_key = ? LIMIT 1',
      [institutionId, email, quizKey]
    );
    const nextAttempts = existing.length > 0 ? Number(existing[0].attempts_used || 1) : 1;

    await pool.query(
      `INSERT INTO student_quiz_attempts (student_email, quiz_key, selected_option, current_question, score, attempts_used, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         selected_option = VALUES(selected_option),
         current_question = VALUES(current_question),
         score = COALESCE(VALUES(score), score)`,
      [email, quizKey, selectedOption ?? null, currentQuestion || 1, computedScore, nextAttempts, institutionId]
    );

    res.json(
      ApiResponse.ok(
        {
          quizKey,
          selectedOption: selectedOption ?? null,
          currentQuestion: currentQuestion || 1,
          score: computedScore,
          attemptsUsed: nextAttempts,
        },
        'Quiz progress saved'
      )
    );
  }),

  getFeedbacks: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);

    const [feedbackRows]: any = await pool.query(
      `SELECT * FROM teacher_feedbacks
       WHERE institution_id = ? AND student_email = ?
       ORDER BY id DESC LIMIT 200`,
      [institutionId, email]
    );

    const [gradedRows]: any = await pool.query(
      `SELECT * FROM student_submissions
       WHERE institution_id = ? AND student_email = ? AND status = 'Graded'
       ORDER BY COALESCE(graded_at, created_at) DESC LIMIT 200`,
      [institutionId, email]
    );

    res.json(
      ApiResponse.ok(
        {
          tutorFeedbacks: feedbackRows.map((f: any) => ({
            id: String(f.id),
            category: f.category,
            date: f.date_label,
            title: `${f.class_code} — ${f.category}`,
            summary: f.feedback_text,
            authorName: f.author_name,
            authorRole: f.author_role,
            authorAvatar: f.author_avatar || '/image/avatar-tutor-1.png',
          })),
          gradedSubmissions: gradedRows.map((s: any) => ({
            id: String(s.id),
            taskTitle: s.task_title,
            taskType: s.task_type,
            classCode: s.class_code,
            currentScore: s.current_score !== null ? Number(s.current_score) : undefined,
            maxScore: s.max_score,
            notes: s.notes || '',
            gradedBy: s.graded_by || 'Dr. Maya Lin, M.Hum.',
            date: s.submitted_at_label,
          })),
        },
        'Student feedbacks retrieved'
      )
    );
  }),

  getSupportTickets: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      `SELECT * FROM support_tickets
       WHERE institution_id = ? AND created_by_email = ?
       ORDER BY id DESC LIMIT 200`,
      [institutionId, email]
    );

    res.json(
      ApiResponse.ok(
        rows.map((t: any) => ({
          id: String(t.id),
          ticketId: t.ticket_id,
          subject: t.subject,
          status: t.status,
          lastUpdated: t.last_updated,
          category: t.category,
          priority: t.priority,
          description: t.description || '',
        })),
        'Student support tickets retrieved'
      )
    );
  }),

  createSupportTicket: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const { subject, category, description } = req.body;
    const ticketId = `#ELW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

    const [result]: any = await pool.query(
      `INSERT INTO support_tickets (ticket_id, subject, status, last_updated, category, priority, created_by_email, description, institution_id)
       VALUES (?, ?, 'Open', ?, ?, 'Medium', ?, ?, ?)`,
      [ticketId, subject, now, category || 'General', email, description || '', institutionId]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: name,
      userRole: req.user?.role || 'student',
      action: 'CREATE',
      resource: 'SUPPORT_TICKETS',
      details: `Student opened support ticket ${ticketId}: ${subject}`,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          ticketId,
          subject,
          status: 'Open',
          lastUpdated: now,
          category: category || 'General',
          priority: 'Medium',
          description: description || '',
        },
        'Support ticket submitted successfully'
      )
    );
  }),

  getCalendar: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);

    const [schedules]: any = await pool.query(
      'SELECT * FROM teaching_schedules WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const [assessments]: any = await pool.query(
      'SELECT * FROM assessments WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const [submissions]: any = await pool.query(
      'SELECT task_title, status FROM student_submissions WHERE institution_id = ? AND student_email = ? LIMIT 200',
      [institutionId, email]
    );

    const submittedTitles = new Set(
      submissions.map((s: any) => String(s.task_title || '').toLowerCase())
    );

    const [enrolledRows]: any = await pool.query(
      'SELECT class_code FROM teacher_students WHERE institution_id = ? AND email = ?',
      [institutionId, email]
    );
    const enrolledCodes = new Set<string>();
    for (const row of enrolledRows) {
      const code = String(row.class_code || '').toLowerCase();
      if (code) enrolledCodes.add(code);
    }
    const [classRows]: any = await pool.query(
      'SELECT class_code, name, schedule_date FROM classes WHERE institution_id = ?',
      [institutionId]
    );
    const classByCode = new Map<string, { name: string; scheduleDate: string | null }>();
    for (const row of classRows) {
      classByCode.set(String(row.class_code || '').toLowerCase(), {
        name: String(row.name || ''),
        scheduleDate: asCalendarIso(row.schedule_date),
      });
    }
    const enrolledNames = new Set(
      [...enrolledCodes]
        .map((code) => classByCode.get(code)?.name.toLowerCase())
        .filter((name): name is string => Boolean(name))
    );

    const belongsToStudent = (row: any) => {
      const fields = [row.class_code, row.class_name, row.className, row.program]
        .map((value) => String(value || '').toLowerCase())
        .filter(Boolean);
      return fields.some((value) => enrolledCodes.has(value) || enrolledNames.has(value));
    };
    const mineSchedules = schedules.filter(belongsToStudent);
    const mineAssessments = assessments.filter(belongsToStudent);
    const [academicRows]: any = await pool.query(
      'SELECT * FROM academic_calendar_events WHERE institution_id = ? ORDER BY start_date ASC LIMIT 100',
      [institutionId]
    );

    const windowStart = new Date();
    windowStart.setDate(1);
    windowStart.setHours(0, 0, 0, 0);
    const windowEnd = new Date(windowStart);
    windowEnd.setDate(windowEnd.getDate() + 120);
    const todayIso = isoFromDate(new Date());

    const scheduleEvents = mineSchedules.flatMap((s: any) => {
      const meta = classByCode.get(String(s.class_code || '').toLowerCase());
      const dates = expandScheduleDates(s.day_label || '', meta?.scheduleDate || null, windowStart, windowEnd);
      return dates.map((date) => {
        const parsed = parseIsoDate(date);
        return {
          id: `sched-${s.id}-${date}`,
          title: `${s.class_code}: ${s.topic || s.class_name}`,
          category: 'e-talks',
          categoryLabel: 'Class session',
          unit: `${s.program} • ${s.class_name}`,
          className: s.class_name,
          classCode: s.class_code,
          roomPlatform: s.room_platform || '',
          meetingLink: s.meeting_link || '',
          date,
          dayNumber: parsed.getDate(),
          month: parsed.getMonth(),
          year: parsed.getFullYear(),
          timeText: s.time_slot || 'Time not set',
          duration: '90 mins',
          description: `${s.class_name} (${s.program}) ${s.room_platform ? `in ${s.room_platform}` : ''}`.trim(),
          status: date < todayIso ? 'completed' : 'upcoming',
          actionText: s.meeting_link ? 'Join Session' : undefined,
        };
      });
    });

    const assessmentEvents = mineAssessments.flatMap((a: any) => {
      const date = parseLooseDate(String(a.due_date || ''));
      if (!date) return [];
      const parsed = parseIsoDate(date);
      const isDone = submittedTitles.has(String(a.title || '').toLowerCase()) || a.status === 'Closed';
      const typeLower = String(a.type || '').toLowerCase();
      const category = typeLower.includes('group')
        ? 'group-work'
        : typeLower.includes('achievement') || typeLower === 'test'
          ? 'achievement'
          : typeLower.includes('quiz') || typeLower.includes('form')
            ? 'quiz'
            : 'assignment';
      return [
        {
          id: `assess-${a.id}`,
          title: a.title,
          category,
          categoryLabel: a.type || 'Assessment',
          unit: `${a.program} • ${a.class_name}`,
          date,
          dayNumber: parsed.getDate(),
          month: parsed.getMonth(),
          year: parsed.getFullYear(),
          timeText: `Due ${a.due_date}`,
          duration: category === 'quiz' || category === 'achievement' ? '45 mins' : 'Submission',
          description: `${a.type} for ${a.class_name} (${a.program}).`,
          status: isDone ? 'completed' : date < todayIso ? 'overdue' : 'upcoming',
          actionText: isDone ? undefined : category === 'quiz' ? 'Start Quiz' : 'Submit Task',
        },
      ];
    });

    const academicEvents = academicRows.flatMap((row: any) => {
      const date = asCalendarIso(row.start_date);
      if (!date) return [];
      const parsed = parseIsoDate(date);
      return [
        {
          id: `academic-${row.id}`,
          title: row.title,
          category: 'other',
          categoryLabel: row.event_type || 'Academic',
          unit: 'Academic calendar',
          date,
          dayNumber: parsed.getDate(),
          month: parsed.getMonth(),
          year: parsed.getFullYear(),
          timeText: row.event_type || 'All day',
          description: row.notes || row.title,
          status: date < todayIso ? 'completed' : 'upcoming',
        },
      ];
    });

    res.json(
      ApiResponse.ok(
        {
          events: [...scheduleEvents, ...assessmentEvents, ...academicEvents],
        },
        'Student calendar events retrieved'
      )
    );
  }),

  getProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);

    const [stepRows]: any = await pool.query(
      'SELECT * FROM student_learning_progress WHERE student_email = ? AND institution_id = ? ORDER BY step_id ASC',
      [email, institutionId]
    );
    const [subRows]: any = await pool.query(
      'SELECT * FROM student_submissions WHERE student_email = ? AND institution_id = ? ORDER BY id DESC LIMIT 100',
      [email, institutionId]
    );
    const [quizRows]: any = await pool.query(
      'SELECT * FROM student_quiz_attempts WHERE student_email = ? AND institution_id = ? ORDER BY updated_at DESC LIMIT 50',
      [email, institutionId]
    );
    const [goalRows]: any = await pool.query(
      'SELECT * FROM student_goals WHERE student_email = ? AND institution_id = ? ORDER BY id DESC LIMIT 50',
      [email, institutionId]
    );

    const [examRows]: any = await pool.query(
      `SELECT d.id, d.section_id, d.status, d.updated_at, d.total_score, d.skill_breakdown_json, s.title, s.passing_score
       FROM student_exam_drafts d
       LEFT JOIN assessment_sections s ON s.id = d.section_id
       WHERE d.student_email = ? AND d.institution_id = ? AND d.status IN ('submitted', 'graded', 'needs_grading')
       ORDER BY d.updated_at DESC`,
      [email, institutionId]
    );
    const [contentRows]: any = await pool.query(
      `SELECT p.updated_at, p.status, c.title, c.content_type
       FROM student_unit_content_progress p
       JOIN learning_contents c ON c.id = p.content_id
       WHERE p.student_email = ? AND p.institution_id = ?
       ORDER BY p.updated_at DESC
       LIMIT 20`,
      [email, institutionId]
    );
    const [lsuProgRows]: any = await pool
      .query(
        `SELECT p.updated_at, p.watch_completed, p.gamified_completed, p.smartbook_completed,
                p.gamified_score, u.unit_number, u.unit_title
         FROM learnspace_unit_progress p
         JOIN learnspace_units u ON u.id = p.unit_id
         WHERE LOWER(p.student_email) = LOWER(?) AND p.institution_id = ?
         ORDER BY p.updated_at DESC
         LIMIT 20`,
        [email, institutionId]
      )
      .catch(() => [[]]);
    const lsuDoneModesCount = (lsuProgRows || []).reduce(
      (acc: number, r: any) =>
        acc +
        (Number(r.watch_completed) === 1 ? 1 : 0) +
        (Number(r.gamified_completed) === 1 ? 1 : 0) +
        (Number(r.smartbook_completed) === 1 ? 1 : 0),
      0
    );

    const completedSteps = stepRows.filter((r: any) => r.status === 'Completed').length;
    const totalSteps = stepRows.length;
    const avgStepProgress =
      stepRows.length > 0
        ? Math.round(stepRows.reduce((acc: number, r: any) => acc + Number(r.progress || 0), 0) / stepRows.length)
        : 0;

    const gradedSubs = subRows.filter((s: any) => s.current_score !== null && s.current_score !== undefined);
    const avgSubScore =
      gradedSubs.length > 0
        ? Math.round(gradedSubs.reduce((acc: number, s: any) => acc + Number(s.current_score), 0) / gradedSubs.length)
        : 0;

    const assessmentRecords = [
      ...subRows.map((s: any) => ({
        id: `sub-${s.id}`,
        name: s.task_title,
        type: s.task_type || 'Assignment',
        date: s.submitted_at_label || formatActivityTime(s.created_at),
        score:
          s.current_score !== null && s.current_score !== undefined
            ? `${s.current_score}/${s.max_score || 100}`
            : 'Pending',
        status: s.status === 'Graded' ? 'Passed' : 'In Review',
      })),
      ...quizRows
        .filter((q: any) => q.score !== null && q.score !== undefined)
        .map((q: any) => ({
          id: `quiz-${q.id}`,
          name: `Quiz: ${q.quiz_key}`,
          type: 'Quiz',
          date: new Date(q.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          score: `${q.score}/100`,
          status: Number(q.score) >= 70 ? 'Passed' : 'Needs Review',
        })),
      ...examRows.map((e: any) => ({
        id: `exam-${e.id || e.section_id}`,
        name: e.title || `Exam Section #${e.section_id}`,
        type: 'Interactive Exam',
        date: new Date(e.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        score:
          e.status === 'needs_grading'
            ? e.total_score !== null && e.total_score !== undefined
              ? `${e.total_score}/100 (Pending Review)`
              : 'Pending Grading'
            : `${e.total_score ?? 0}/100`,
        status:
          e.status === 'needs_grading'
            ? 'In Review'
            : Number(e.total_score ?? 0) >= Number(e.passing_score ?? 70)
            ? 'Passed'
            : 'Needs Review',
      })),
    ];

    const skillReport = await buildGradeReport(institutionId, [email]);
    const measuredSkills = (skillReport[0]?.skills || []).filter((skill) => skill.possible > 0);
    const skillAvg = measuredSkills.length
      ? Math.round(measuredSkills.reduce((sum, skill) => sum + skill.percentage, 0) / measuredSkills.length)
      : 0;
    const submissionGoalProgress = subRows.length ? Math.min(100, Math.round((subRows.length / 5) * 100)) : 0;
    const scoreGoalProgress = gradedSubs.length ? (avgSubScore >= 80 ? 100 : Math.round((avgSubScore / 80) * 100)) : 0;

    const submissionDerivedGoals = [
      {
        id: 'goal-sub-count',
        title: 'Complete Assignment Submissions',
        subtitle: `${subRows.length} of 5 coursework tasks submitted`,
        progress: submissionGoalProgress,
        status: submissionGoalProgress >= 100 ? 'Completed' : 'In Progress',
      },
      {
        id: 'goal-sub-score',
        title: 'Maintain Submission Score >= 80%',
        subtitle: gradedSubs.length
          ? `Current evaluated submission average: ${avgSubScore}/100`
          : 'No graded submission yet',
        progress: scoreGoalProgress,
        status: gradedSubs.length === 0 ? 'In Progress' : avgSubScore >= 80 ? 'On Track' : 'In Progress',
      },
      {
        id: 'goal-skill-mastery',
        title: 'Skill Mastery from Submitted Exams',
        subtitle: measuredSkills.length
          ? `Average of ${measuredSkills.length} scored skill${measuredSkills.length === 1 ? '' : 's'}`
          : 'No scored exam yet',
        progress: skillAvg,
        status: skillAvg >= 80 ? 'On Track' : 'In Progress',
      },
    ];

    const activities = [
      ...subRows.map((row: any) => ({
        id: `sub-${row.id}`,
        title: row.status === 'Graded' ? 'Graded submission' : 'Submitted work',
        subtitle: row.task_title,
        timestamp: formatActivityTime(row.created_at),
        type: 'assignment',
        at: new Date(row.created_at).getTime() || 0,
      })),
      ...quizRows.map((row: any) => ({
        id: `quiz-${row.id}`,
        title: 'Quiz attempt',
        subtitle: row.quiz_key,
        timestamp: formatActivityTime(row.updated_at),
        type: 'quiz',
        at: new Date(row.updated_at).getTime() || 0,
      })),
      ...examRows.map((row: any) => ({
        id: `exam-${row.updated_at}-${row.title || ''}`,
        title: 'Submitted exam',
        subtitle: row.title || 'Assessment section',
        timestamp: formatActivityTime(row.updated_at),
        type: 'quiz',
        at: new Date(row.updated_at).getTime() || 0,
      })),
      ...contentRows.map((row: any) => ({
        id: `content-${row.updated_at}-${row.title}`,
        title: row.status === 'completed' ? 'Completed unit content' : 'Opened unit content',
        subtitle: row.title,
        timestamp: formatActivityTime(row.updated_at),
        type: row.content_type === 'smartbook' ? 'smartbook' : row.content_type === 'gamified' ? 'quiz' : 'assignment',
        at: new Date(row.updated_at).getTime() || 0,
      })),
      ...(lsuProgRows || []).map((row: any) => ({
        id: `lsu-${row.unit_number}-${row.updated_at}`,
        title:
          Number(row.smartbook_completed) === 1
            ? 'Completed LearnSpace Unit (3 Modes)'
            : Number(row.gamified_completed) === 1
              ? `Completed Gamified (${row.gamified_score || 0}/100)`
              : 'Studied LearnSpace Unit',
        subtitle: `Unit ${row.unit_number}: ${row.unit_title}`,
        timestamp: formatActivityTime(row.updated_at),
        type: Number(row.smartbook_completed) === 1 ? 'smartbook' : 'quiz',
        at: new Date(row.updated_at).getTime() || 0,
      })),
    ]
      .sort((a, b) => b.at - a.at)
      .slice(0, 8)
      .map(({ at, ...item }) => item);

    const customGoals = goalRows.map((g: any) => ({
      id: String(g.id),
      title: g.title,
      subtitle: g.subtitle || `Custom Goal • Target Date: ${g.target_date || 'End of Semester'}`,
      progress: Number(g.progress || 0),
      status: g.status || 'In Progress',
    }));

    const goals = [...submissionDerivedGoals, ...customGoals];

    res.json(
      ApiResponse.ok(
        {
          overallPercentage: avgStepProgress,
          completedActivities:
            completedSteps +
            subRows.length +
            contentRows.filter((row: any) => row.status === 'completed').length +
            lsuDoneModesCount,
          totalActivities:
            totalSteps +
            subRows.length +
            contentRows.length +
            examRows.length +
            (lsuProgRows?.length || 0) * 3,
          averageScore: avgSubScore,
          assessmentRecords,
          goals,
          activities,
          trendPoints: buildSkillTrend(examRows),
          streakDays: streakFromDates([
            ...subRows.map((row: any) => row.created_at),
            ...quizRows.map((row: any) => row.updated_at),
            ...examRows.map((row: any) => row.updated_at),
            ...contentRows.map((row: any) => row.updated_at),
          ]),
        },
        'Student progress summary retrieved'
      )
    );
  }),

  createGoal: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const { title, subtitle, targetDate } = req.body;
    const computedSubtitle = subtitle || `Custom Goal • Target Date: ${targetDate || 'End of Semester'}`;

    const [result]: any = await pool.query(
      `INSERT INTO student_goals (student_email, institution_id, title, subtitle, progress, target_date, status)
       VALUES (?, ?, ?, ?, 0, ?, 'In Progress')`,
      [email, institutionId, title, computedSubtitle, targetDate || 'End of Semester']
    );

    await auditService.record({
      userId: req.user?.id,
      userName: name,
      userRole: req.user?.role || 'student',
      action: 'CREATE',
      resource: 'STUDENT_GOALS',
      details: `Student created learning goal: ${title}`,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          subtitle: computedSubtitle,
          progress: 0,
          status: 'In Progress',
        },
        'Learning goal created successfully'
      )
    );
  }),

  getLearnSpace: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [assignedRows]: any = await pool.query(
      'SELECT DISTINCT program_code FROM student_programs WHERE institution_id = ? AND LOWER(student_email) = LOWER(?)',
      [institutionId, email]
    );
    const [paymentRows]: any = await pool.query(
      'SELECT program_code, program_name, amount, currency, status FROM program_payments WHERE institution_id = ? AND LOWER(student_email) = LOWER(?) ORDER BY id DESC',
      [institutionId, email]
    );
    const approvedCodes = assignedRows.map((r: any) => String(r.program_code || '').toUpperCase()).filter(Boolean);

    const [allCourses]: any = await pool.query(
      "SELECT id, title, category, program, program_code, description, units_count, materials_count, thumbnail FROM courses WHERE institution_id = ? AND status = 'Published' ORDER BY id ASC LIMIT 50",
      [institutionId]
    );
    const [materials]: any = await pool.query(
      'SELECT id, title, program, class_code, material_type, file_size, updated_label, icon_type, file_id FROM teacher_materials WHERE institution_id = ? ORDER BY id DESC LIMIT 50',
      [institutionId]
    );
    const [allContentRows]: any = await pool.query(
      "SELECT * FROM learning_contents WHERE institution_id = ? AND status = 'Published' ORDER BY unit_number ASC, id ASC LIMIT 200",
      [institutionId]
    );

    const courses =
      approvedCodes.length > 0
        ? allCourses.filter((c: any) => {
            const pCode = String(c.program_code || '').toUpperCase();
            const pName = String(c.program || '').toUpperCase();
            return approvedCodes.some((code: string) => pCode === code || pName.includes(code));
          })
        : [];

    const contentRows =
      approvedCodes.length > 0
        ? allContentRows.filter((r: any) =>
            approvedCodes.includes(String(r.program_code || '').toUpperCase())
          )
        : [];

    const filteredMaterials =
      approvedCodes.length > 0
        ? materials.filter((m: any) => {
            const mProg = String(m.program || '').toUpperCase();
            return approvedCodes.some((code: string) => mProg.includes(code));
          })
        : [];
    const [progressRows]: any = await pool.query(
      'SELECT content_id, status, quiz_score FROM student_unit_content_progress WHERE institution_id = ? AND student_email = ?',
      [institutionId, email]
    );

    const progressByContent = new Map<number, { status: string; quizScore: number | null }>();
    for (const pr of progressRows) {
      progressByContent.set(Number(pr.content_id), {
        status: pr.status || 'not-started',
        quizScore: pr.quiz_score !== null ? Number(pr.quiz_score) : null,
      });
    }

    const unitContents = contentRows.map((r: any) => {
      let embeddedQuiz: any[] = [];
      if (r.embedded_quiz_json) {
        try {
          embeddedQuiz = JSON.parse(r.embedded_quiz_json);
        } catch {
          embeddedQuiz = [];
        }
      }
      const prog = progressByContent.get(Number(r.id));
      return {
        id: String(r.id),
        programCode: r.program_code,
        unitNumber: Number(r.unit_number),
        unitTitle: r.unit_title,
        contentType: r.content_type,
        title: r.title,
        description: r.description || '',
        learningObjectives: r.learning_objectives || '',
        bodyText: r.body_text || '',
        videoUrl: r.video_url || '',
        audioUrl: r.audio_url || '',
        pptUrl: r.ppt_url || '',
        embeddedQuiz,
        durationLabel: r.duration_label || '10 mins',
        progressStatus: prog?.status || 'not-started',
        quizScore: prog?.quizScore ?? null,
        locked: false,
      };
    });

    const byType = new Map<string, any[]>();
    for (const item of unitContents) {
      const list = byType.get(item.contentType) || [];
      list.push(item);
      byType.set(item.contentType, list);
    }
    for (const list of byType.values()) {
      list.sort((a, b) => a.unitNumber - b.unitNumber || Number(a.id) - Number(b.id));
      let waiting = false;
      for (const item of list) {
        item.locked = waiting;
        if (item.progressStatus !== 'completed') waiting = true;
      }
    }

    const videos = courses.map((c: any, idx: number) => ({
      id: 100 + Number(c.id || idx),
      title: c.title,
      duration: `${Math.max(4, Number(c.units_count || 3))} mins`,
      status: idx === 0 ? 'completed' : 'not-started',
      thumbnail: c.thumbnail || '/image/hero_laptop.webp',
    }));

    const pendingPayments = (paymentRows || [])
      .filter((p: any) => String(p.status || '') === 'Pending')
      .map((p: any) => ({
        programCode: p.program_code,
        programName: p.program_name || `${p.program_code} Program`,
        amount: Number(p.amount || 0),
        currency: p.currency || 'IDR',
        status: p.status,
      }));

    res.json(
      ApiResponse.ok(
        {
          approvedPrograms: approvedCodes,
          pendingPayments,
          videos,
          unitContents,
          materials: filteredMaterials.map((m: any) => ({
            id: String(m.id),
            title: m.title,
            program: m.program,
            classCode: m.class_code,
            type: m.material_type,
            size: m.file_size,
            updatedAt: m.updated_label,
            iconType: m.icon_type,
            fileId: m.file_id || undefined,
          })),
        },
        'LearnSpace content retrieved'
      )
    );
  }),

  updateUnitContentProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const contentId = Number(req.params.contentId);
    if (!Number.isFinite(contentId) || contentId <= 0) {
      throw ApiError.badRequest('Invalid contentId');
    }
    const { status, quizScore } = req.body;
    const [currentRows]: any = await pool.query(
      'SELECT program_code, content_type, unit_number FROM learning_contents WHERE id = ? AND institution_id = ? LIMIT 1',
      [contentId, institutionId]
    );
    if (!currentRows.length) throw ApiError.notFound('Unit content not found');
    const current = currentRows[0];

    const [accessRows]: any = await pool.query(
      'SELECT id FROM student_programs WHERE COALESCE(institution_id, 1) = ? AND LOWER(student_email) = LOWER(?) AND UPPER(program_code) = UPPER(?) LIMIT 1',
      [institutionId, email, current.program_code]
    );
    if (!accessRows.length) {
      throw ApiError.forbidden('Course access is locked until payment is approved by Superadmin.');
    }
    const [blocked]: any = await pool.query(
      `SELECT c.id
       FROM learning_contents c
       LEFT JOIN student_unit_content_progress p
         ON p.content_id = c.id AND p.student_email = ? AND p.institution_id = c.institution_id
       WHERE c.institution_id = ? AND c.status = 'Published' AND c.program_code = ? AND c.content_type = ?
         AND (c.unit_number < ? OR (c.unit_number = ? AND c.id < ?))
         AND (p.status IS NULL OR p.status <> 'completed')
       LIMIT 1`,
      [
        email,
        institutionId,
        current.program_code,
        current.content_type,
        current.unit_number,
        current.unit_number,
        contentId,
      ]
    );
    if (blocked.length) {
      throw ApiError.badRequest('Finish the previous unit before opening this one.');
    }

    await pool.query(
      `INSERT INTO student_unit_content_progress (student_email, content_id, status, quiz_score, institution_id)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), quiz_score = COALESCE(VALUES(quiz_score), quiz_score)`,
      [email, contentId, status, quizScore ?? null, institutionId]
    );

    res.json(
      ApiResponse.ok(
        {
          contentId: String(contentId),
          status,
          quizScore: quizScore ?? null,
        },
        'Unit content progress saved'
      )
    );
  }),

  getAiChats: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const contextModule = String(req.query.contextModule || 'meet-eling');

    const [rows]: any = await pool.query(
      `SELECT id, context_module, user_message, ai_reply, created_at
       FROM student_ai_chats
       WHERE institution_id = ? AND student_email = ? AND context_module = ?
       ORDER BY id ASC LIMIT 100`,
      [institutionId, email, contextModule]
    );

    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          contextModule: r.context_module,
          userMessage: r.user_message,
          aiReply: r.ai_reply,
          time: r.created_at
            ? new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Saved',
        })),
        'AI chat history retrieved'
      )
    );
  }),

  sendAiChat: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const { message, contextModule, unitTitle } = req.body;
    const [classRows]: any = await pool.query(
      `SELECT class_code, program FROM teacher_students
       WHERE institution_id = ? AND email = ? ORDER BY id ASC LIMIT 1`,
      [institutionId, email]
    );
    const [pendingRows]: any = await pool.query(
      `SELECT task_title, class_code FROM student_submissions
       WHERE institution_id = ? AND student_email = ? AND status = 'Pending'
       ORDER BY id DESC LIMIT 1`,
      [institutionId, email]
    );
    const classCode = classRows[0]?.class_code || 'your class';
    const program = classRows[0]?.program || 'your program';
    const pendingTask = pendingRows[0]?.task_title || 'no pending assignment';

    const aiResult = await aiTutorService.generateReply({
      studentEmail: email,
      institutionId,
      program,
      classCode,
      pendingTask,
      contextModule: contextModule || 'meet-eling',
      unitTitle,
      message: String(message || ''),
    });
    const aiReply = aiResult.reply;

    const [result]: any = await pool.query(
      `INSERT INTO student_ai_chats (student_email, institution_id, context_module, user_message, ai_reply)
       VALUES (?, ?, ?, ?, ?)`,
      [email, institutionId, contextModule || 'meet-eling', message, aiReply]
    );

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          contextModule: contextModule || 'meet-eling',
          userMessage: message,
          aiReply,
          provider: aiResult.provider,
          quotaRemaining: aiResult.quotaRemaining,
          dailyLimit: aiResult.dailyLimit,
          sources: aiResult.sources,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        'AI coaching response generated and saved'
      )
    );
  }),

  // --- Fase 3 PRD: Interactive Exam Runner (Start Attempt, Auto-Save Draft, Submit, & 6-Skill Progress) ---
  getExams: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [enrolledRows]: any = await pool.query(
      'SELECT program_code FROM student_programs WHERE institution_id = ? AND student_email = ?',
      [institutionId, email]
    );
    const enrolledPrograms = new Set(
      enrolledRows.map((r: any) => String(r.program_code || '').toUpperCase()).filter(Boolean)
    );

    const [allSections]: any = await pool.query(
      "SELECT * FROM assessment_sections WHERE institution_id = ? AND status = 'Published' ORDER BY section_order ASC, id ASC LIMIT 100",
      [institutionId]
    );
    const sections =
      enrolledPrograms.size > 0
        ? allSections.filter((s: any) => enrolledPrograms.has(String(s.program_code || '').toUpperCase()))
        : allSections;

    const [questions]: any = await pool.query(
      'SELECT * FROM assessment_questions WHERE institution_id = ? ORDER BY section_id ASC, question_order ASC, id ASC LIMIT 500',
      [institutionId]
    );
    const [drafts]: any = await pool.query(
      'SELECT * FROM student_exam_drafts WHERE institution_id = ? AND student_email = ?',
      [institutionId, email]
    );

    const draftBySection = new Map<number, any>();
    for (const d of drafts) {
      let answers: Record<string, string> = {};
      let skillBreakdown: Record<string, { earned: number; possible: number }> = {};
      let adaptiveState: AdaptiveSessionState | null = null;
      try {
        if (d.answers_json) answers = JSON.parse(d.answers_json);
      } catch {}
      try {
        if (d.skill_breakdown_json) skillBreakdown = JSON.parse(d.skill_breakdown_json);
      } catch {}
      try {
        if (d.adaptive_state_json) adaptiveState = JSON.parse(d.adaptive_state_json);
      } catch {}
      draftBySection.set(Number(d.section_id), {
        status: d.status || 'draft',
        answers,
        totalScore: d.total_score !== null && d.total_score !== undefined ? Number(d.total_score) : null,
        attemptsUsed: Number(d.attempts_used || 0),
        startedAt: d.started_at ? new Date(d.started_at).toISOString() : null,
        expiresAt: d.expires_at ? new Date(d.expires_at).toISOString() : null,
        randomSeed: d.random_seed !== null && d.random_seed !== undefined ? Number(d.random_seed) : null,
        skillBreakdown,
        adaptiveState,
        updatedAt: d.updated_at,
      });
    }

    const bySection = new Map<number, any[]>();
    for (const q of questions) {
      let options: string[] = [];
      try {
        if (q.options_json) options = JSON.parse(q.options_json);
      } catch {}
      const list = bySection.get(Number(q.section_id)) || [];
      list.push({
        id: String(q.id),
        questionOrder: Number(q.question_order),
        questionType: q.question_type,
        skillCategory: q.skill_category,
        difficulty: q.difficulty,
        weight: Number(q.weight || 10),
        prompt: q.prompt,
        options,
      });
      bySection.set(Number(q.section_id), list);
    }

    res.json(
      ApiResponse.ok(
        sections.map((s: any) => {
          const d = draftBySection.get(Number(s.id));
          const seed = d?.randomSeed || Number(s.id) * 9973 + email.length * 31;
          let secQuestions = [...(bySection.get(Number(s.id)) || [])];
          if (Boolean(s.shuffle_questions)) {
            secQuestions = seededShuffle(secQuestions, seed);
          }
          if (Boolean(s.shuffle_options)) {
            secQuestions = secQuestions.map((q) => ({
              ...q,
              options:
                Array.isArray(q.options) && q.options.length > 1
                  ? seededShuffle(q.options, seed + Number(q.id || 1) * 17)
                  : q.options,
            }));
          }

          const isAdaptive = Boolean(s.adaptive_mode);
          const adaptiveLimit = Math.min(
            Math.max(1, secQuestions.length),
            Number(s.adaptive_question_limit ?? 10)
          );
          let adaptiveCurrentQuestion: any = null;
          let adaptiveSummary: any = null;
          if (isAdaptive && d?.adaptiveState) {
            const st: AdaptiveSessionState = d.adaptiveState;
            if (!st.finished && st.currentQuestionId) {
              const found = secQuestions.find((q) => String(q.id) === String(st.currentQuestionId));
              if (found) {
                adaptiveCurrentQuestion = sanitizeAdaptiveQuestion(
                  found,
                  Boolean(s.shuffle_options),
                  seed
                );
              }
            }
            if (Array.isArray(st.history) && st.history.length > 0) {
              adaptiveSummary = summarizeAdaptiveHistory(st.history);
            }
          }

          return {
            id: String(s.id),
            title: s.title,
            sectionOrder: Number(s.section_order || 1),
            navigationMode: s.navigation_mode || 'flexible',
            programCode: s.program_code || 'SHINE',
            timeLimitMinutes: Number(s.time_limit_minutes ?? 15),
            maxAttempts: Number(s.max_attempts ?? 3),
            passingScore: Number(s.passing_score ?? 70),
            shuffleQuestions: Boolean(s.shuffle_questions),
            shuffleOptions: Boolean(s.shuffle_options),
            adaptiveMode: isAdaptive,
            adaptiveQuestionLimit: adaptiveLimit,
            adaptiveCurrentQuestion,
            adaptiveProgress:
              isAdaptive && d?.adaptiveState
                ? {
                    currentTier: d.adaptiveState.currentTier,
                    answeredCount: d.adaptiveState.history?.length || 0,
                    limit: d.adaptiveState.limit || adaptiveLimit,
                    finished: Boolean(d.adaptiveState.finished),
                  }
                : null,
            adaptiveSummary,
            reviewPolicy: s.review_policy || 'full_review',
            deadlineAt: s.deadline_at ? new Date(s.deadline_at).toISOString() : null,
            // Anti-cheat: in Adaptive CAT mode, never leak the full question bank to the browser
            questions: isAdaptive ? [] : secQuestions,
            poolCount: secQuestions.length,
            draftStatus: d?.status || 'draft',
            startedAt: d?.startedAt || null,
            expiresAt: d?.expiresAt || null,
            savedAnswers: d?.answers || {},
            totalScore: d?.totalScore ?? null,
            attemptsUsed: d?.attemptsUsed ?? 0,
            skillBreakdown: d?.skillBreakdown || {},
          };
        }),
        'Student exams retrieved'
      )
    );
  }),

  startExam: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const sectionId = Number(req.params.sectionId);
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      throw ApiError.badRequest('Invalid sectionId');
    }

    const [secRows]: any = await pool.query(
      "SELECT * FROM assessment_sections WHERE id = ? AND institution_id = ? AND status = 'Published' LIMIT 1",
      [sectionId, institutionId]
    );
    if (secRows.length === 0) {
      throw ApiError.notFound('Exam section not found or not published');
    }
    const sec = secRows[0];

    const [enrolledRows]: any = await pool.query(
      'SELECT program_code FROM student_programs WHERE institution_id = ? AND student_email = ?',
      [institutionId, email]
    );
    if (enrolledRows.length > 0) {
      const enrolledSet = new Set(enrolledRows.map((r: any) => String(r.program_code || '').toUpperCase()));
      if (!enrolledSet.has(String(sec.program_code || '').toUpperCase())) {
        throw ApiError.forbidden('You are not enrolled in the program for this exam section.');
      }
    }

    if (sec.navigation_mode === 'sequential') {
      const [prevSecs]: any = await pool.query(
        `SELECT s.id FROM assessment_sections s
         WHERE s.institution_id = ? AND s.status = 'Published' AND s.program_code = ? AND s.section_order < ?`,
        [institutionId, sec.program_code, Number(sec.section_order || 1)]
      );
      if (prevSecs.length > 0) {
        const prevIds = prevSecs.map((p: any) => Number(p.id));
        const [donePrev]: any = await pool.query(
          `SELECT COUNT(*) AS cnt FROM student_exam_drafts
           WHERE institution_id = ? AND student_email = ? AND section_id IN (?) AND status IN ('submitted', 'needs_grading', 'graded')`,
          [institutionId, email, prevIds]
        );
        if (Number(donePrev[0]?.cnt || 0) < prevIds.length) {
          throw ApiError.forbidden('Complete the previous exam section before starting this one.');
        }
      }
    }

    const [draftRows]: any = await pool.query(
      'SELECT attempts_used FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND section_id = ? LIMIT 1',
      [institutionId, email, sectionId]
    );
    const prevAttempts = Number(draftRows[0]?.attempts_used || 0);
    const maxAttempts = Number(sec.max_attempts ?? 3);
    if (maxAttempts > 0 && prevAttempts >= maxAttempts) {
      throw ApiError.forbidden(`Maximum attempts (${maxAttempts}) reached for this section.`);
    }

    const randomSeed = crypto.randomInt(1, 2147483647);
    const timeLimitMinutes = Number(sec.time_limit_minutes ?? 15);
    const startedAt = new Date();
    const expiresAt = timeLimitMinutes > 0 ? new Date(startedAt.getTime() + timeLimitMinutes * 60_000) : null;

    let adaptiveStateJson: string | null = null;
    let firstAdaptiveQuestion: any = null;
    let adaptiveProgress: any = null;

    if (Boolean(sec.adaptive_mode)) {
      const [secQs]: any = await pool.query(
        'SELECT * FROM assessment_questions WHERE section_id = ? AND institution_id = ? ORDER BY question_order ASC, id ASC',
        [sectionId, institutionId]
      );
      if (!Array.isArray(secQs) || secQs.length === 0) {
        throw ApiError.badRequest('This adaptive exam section has no questions yet.');
      }
      const limit = Math.min(secQs.length, Math.max(1, Number(sec.adaptive_question_limit ?? 10)));
      // Adaptive CAT always starts at Question 1 = Medium
      const picked = pickNextAdaptiveQuestion(secQs, 'Medium', new Set<string>(), randomSeed);
      const initState: AdaptiveSessionState = {
        currentTier: picked ? difficultyToTier(picked.difficulty) : 'Medium',
        currentQuestionId: picked ? String(picked.id) : null,
        limit,
        history: [],
        finished: !picked,
      };
      adaptiveStateJson = JSON.stringify(initState);
      if (picked) {
        firstAdaptiveQuestion = sanitizeAdaptiveQuestion(
          picked,
          Boolean(sec.shuffle_options),
          randomSeed
        );
      }
      adaptiveProgress = {
        currentTier: initState.currentTier,
        answeredCount: 0,
        limit: initState.limit,
        finished: initState.finished,
      };
    }

    await pool.query(
      `INSERT INTO student_exam_drafts (student_email, section_id, answers_json, adaptive_state_json, status, started_at, expires_at, random_seed, institution_id)
       VALUES (?, ?, '{}', ?, 'draft', ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         answers_json = '{}',
         adaptive_state_json = VALUES(adaptive_state_json),
         status = 'draft',
         started_at = VALUES(started_at),
         expires_at = VALUES(expires_at),
         random_seed = VALUES(random_seed)`,
      [email, sectionId, adaptiveStateJson, startedAt, expiresAt, randomSeed, institutionId]
    );

    res.json(
      ApiResponse.ok(
        {
          sectionId: String(sectionId),
          status: 'draft',
          startedAt: startedAt.toISOString(),
          expiresAt: expiresAt ? expiresAt.toISOString() : null,
          randomSeed,
          attemptsUsed: prevAttempts,
          adaptiveMode: Boolean(sec.adaptive_mode),
          currentQuestion: firstAdaptiveQuestion,
          adaptiveProgress,
        },
        'Exam attempt started'
      )
    );
  }),

  answerAdaptiveQuestion: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const sectionId = Number(req.params.sectionId);
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      throw ApiError.badRequest('Invalid sectionId');
    }
    const questionId = String(req.body.questionId || '').trim();
    const submittedAnswer = String(req.body.answer || '').trim();

    const [secRows]: any = await pool.query(
      "SELECT * FROM assessment_sections WHERE id = ? AND institution_id = ? AND status = 'Published' LIMIT 1",
      [sectionId, institutionId]
    );
    if (secRows.length === 0) {
      throw ApiError.notFound('Exam section not found or not published');
    }
    const sec = secRows[0];
    if (!Boolean(sec.adaptive_mode)) {
      throw ApiError.badRequest('This exam section is not configured for Adaptive CAT mode.');
    }

    const [draftRows]: any = await pool.query(
      'SELECT * FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND section_id = ? LIMIT 1',
      [institutionId, email, sectionId]
    );
    if (draftRows.length === 0 || !draftRows[0].adaptive_state_json) {
      throw ApiError.badRequest('No active adaptive attempt found. Please start the exam first.');
    }
    const draft = draftRows[0];
    const state: AdaptiveSessionState = JSON.parse(draft.adaptive_state_json);
    if (state.finished) {
      throw ApiError.conflict('This adaptive exam attempt is already completed.');
    }
    if (String(state.currentQuestionId) !== questionId) {
      throw ApiError.conflict('Question mismatch — adaptive exams do not allow backtracking or skipping.');
    }

    const [secQs]: any = await pool.query(
      'SELECT * FROM assessment_questions WHERE section_id = ? AND institution_id = ? ORDER BY question_order ASC, id ASC',
      [sectionId, institutionId]
    );
    const currentQ = secQs.find((q: any) => String(q.id) === questionId);
    if (!currentQ) {
      throw ApiError.notFound('Current adaptive question not found');
    }

    const expected = String(currentQ.correct_answer || '').trim().toLowerCase();
    const isCorrect = Boolean(expected) && submittedAnswer.toLowerCase() === expected;
    const prevTier = difficultyToTier(currentQ.difficulty);
    const weight = tierToWeight(prevTier);
    const nextTier = computeNextTier(prevTier, isCorrect);

    state.history.push({
      step: state.history.length + 1,
      questionId,
      tier: prevTier,
      weight,
      skillCategory: String(currentQ.skill_category || 'Grammar'),
      correct: isCorrect,
      answer: submittedAnswer,
    });

    const askedSet = new Set(state.history.map((h) => String(h.questionId)));
    const seed = Number(draft.random_seed || sectionId * 9973);
    const shouldFinish = state.history.length >= state.limit;
    const nextQ = shouldFinish ? null : pickNextAdaptiveQuestion(secQs, nextTier, askedSet, seed);

    let answersObj: Record<string, string> = {};
    try {
      if (draft.answers_json) answersObj = JSON.parse(draft.answers_json);
    } catch {}
    answersObj[questionId] = submittedAnswer;

    if (!nextQ) {
      state.finished = true;
      state.currentQuestionId = null;
      state.currentTier = nextTier;
      const summary = summarizeAdaptiveHistory(state.history);
      const nextAttempts = Number(draft.attempts_used || 0) + 1;
      const passingScore = Number(sec.passing_score ?? 70);

      await pool.query(
        `UPDATE student_exam_drafts
         SET answers_json = ?, adaptive_state_json = ?, status = 'submitted',
             total_score = ?, skill_breakdown_json = ?, attempts_used = ?
         WHERE id = ?`,
        [
          JSON.stringify(answersObj),
          JSON.stringify(state),
          summary.score100,
          JSON.stringify(summary.skillBreakdown),
          nextAttempts,
          draft.id,
        ]
      );

      // Sync to student_quiz_attempts so SMF MOELAS & Reports immediately reflect the adaptive score
      await pool.query(
        `INSERT INTO student_quiz_attempts (student_email, quiz_key, score, attempts_used, institution_id)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           score = VALUES(score),
           attempts_used = VALUES(attempts_used),
           updated_at = CURRENT_TIMESTAMP`,
        [email, `ADAPT-${sectionId}`, summary.score100, nextAttempts, institutionId]
      ).catch((err) => {
        console.warn('[studentController] Failed to sync adaptive CAT score to student_quiz_attempts:', err?.message || err);
      });

      res.json(
        ApiResponse.ok(
          {
            finished: true,
            lastResult: { correct: isCorrect, previousTier: prevTier, nextTier },
            totalScore: summary.score100,
            passed: summary.score100 >= passingScore,
            passingScore,
            adaptiveSummary: summary,
          },
          'Adaptive exam completed'
        )
      );
      return;
    }

    state.currentTier = difficultyToTier(nextQ.difficulty);
    state.currentQuestionId = String(nextQ.id);

    await pool.query(
      `UPDATE student_exam_drafts
       SET answers_json = ?, adaptive_state_json = ?
       WHERE id = ?`,
      [JSON.stringify(answersObj), JSON.stringify(state), draft.id]
    );

    res.json(
      ApiResponse.ok(
        {
          finished: false,
          lastResult: { correct: isCorrect, previousTier: prevTier, nextTier: state.currentTier },
          nextQuestion: sanitizeAdaptiveQuestion(nextQ, Boolean(sec.shuffle_options), seed),
          adaptiveProgress: {
            currentTier: state.currentTier,
            answeredCount: state.history.length,
            limit: state.limit,
            finished: false,
          },
        },
        'Adaptive answer graded; next question delivered'
      )
    );
  }),

  saveExamDraft: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const sectionId = Number(req.params.sectionId);
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      throw ApiError.badRequest('Invalid sectionId');
    }

    const [secRows]: any = await pool.query(
      "SELECT id FROM assessment_sections WHERE id = ? AND institution_id = ? AND status = 'Published' LIMIT 1",
      [sectionId, institutionId]
    );
    if (secRows.length === 0) {
      throw ApiError.notFound('Exam section not found or not published');
    }

    const [existingDraft]: any = await pool.query(
      'SELECT status FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND section_id = ? LIMIT 1',
      [institutionId, email, sectionId]
    );
    if (
      existingDraft.length > 0 &&
      existingDraft[0].status &&
      existingDraft[0].status !== 'draft'
    ) {
      throw ApiError.conflict('This attempt has already been submitted. Start a new attempt to retake.');
    }

    const { answers } = req.body;
    await pool.query(
      `INSERT INTO student_exam_drafts (student_email, section_id, answers_json, status, institution_id)
       VALUES (?, ?, ?, 'draft', ?)
       ON DUPLICATE KEY UPDATE answers_json = VALUES(answers_json)`,
      [email, sectionId, JSON.stringify(answers || {}), institutionId]
    );
    res.json(ApiResponse.ok({ sectionId: String(sectionId), status: 'draft' }, 'Exam draft auto-saved'));
  }),

  submitExam: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const sectionId = Number(req.params.sectionId);
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      throw ApiError.badRequest('Invalid sectionId');
    }
    const { answers } = req.body;
    const answerMap: Record<string, string> = answers || {};

    const [secRows]: any = await pool.query(
      "SELECT id, title, section_order, navigation_mode, program_code, max_attempts, passing_score, review_policy, deadline_at FROM assessment_sections WHERE id = ? AND institution_id = ? AND status = 'Published' LIMIT 1",
      [sectionId, institutionId]
    );
    if (secRows.length === 0) {
      throw ApiError.notFound('Exam section not found or not published');
    }
    const sec = secRows[0];

    const [enrolledRows]: any = await pool.query(
      'SELECT program_code FROM student_programs WHERE institution_id = ? AND student_email = ?',
      [institutionId, email]
    );
    if (enrolledRows.length > 0) {
      const enrolledSet = new Set(enrolledRows.map((r: any) => String(r.program_code || '').toUpperCase()));
      if (!enrolledSet.has(String(sec.program_code || '').toUpperCase())) {
        throw ApiError.forbidden('You are not enrolled in the program for this exam section.');
      }
    }

    if (sec.navigation_mode === 'sequential') {
      const [prevSecs]: any = await pool.query(
        `SELECT s.id FROM assessment_sections s
         WHERE s.institution_id = ? AND s.status = 'Published' AND s.program_code = ? AND s.section_order < ?`,
        [institutionId, sec.program_code, Number(sec.section_order || 1)]
      );
      if (prevSecs.length > 0) {
        const prevIds = prevSecs.map((p: any) => Number(p.id));
        const [donePrev]: any = await pool.query(
          `SELECT COUNT(*) AS cnt FROM student_exam_drafts
           WHERE institution_id = ? AND student_email = ? AND section_id IN (?) AND status IN ('submitted', 'needs_grading', 'graded')`,
          [institutionId, email, prevIds]
        );
        if (Number(donePrev[0]?.cnt || 0) < prevIds.length) {
          throw ApiError.forbidden('Complete the previous exam section before submitting this one.');
        }
      }
    }

    const maxAttempts = Number(sec.max_attempts ?? 3);
    const passingScore = Number(sec.passing_score ?? 70);
    const reviewPolicy = String(sec.review_policy || 'full_review');

    const [draftRows]: any = await pool.query(
      'SELECT attempts_used, expires_at FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND section_id = ? LIMIT 1',
      [institutionId, email, sectionId]
    );
    const prevAttempts = Number(draftRows[0]?.attempts_used || 0);
    if (maxAttempts > 0 && prevAttempts >= maxAttempts) {
      throw ApiError.forbidden(`Maximum attempts (${maxAttempts}) reached for this section.`);
    }

    const draftExpiresAt = draftRows[0]?.expires_at ? new Date(draftRows[0].expires_at).getTime() : null;
    const isLate = Boolean(draftExpiresAt && Date.now() > draftExpiresAt + 15_000);

    const [questions]: any = await pool.query(
      'SELECT * FROM assessment_questions WHERE section_id = ? AND institution_id = ? ORDER BY question_order ASC',
      [sectionId, institutionId]
    );

    let objectiveEarned = 0;
    let objectivePossible = 0;
    const skillBreakdown: Record<string, { earned: number; possible: number }> = {};
    const answerKey: Record<string, string> = {};
    const subjectiveEntries: string[] = [];

    for (const q of questions) {
      const weight = Number(q.weight || 10);
      const skill = String(q.skill_category || 'Grammar');
      if (!skillBreakdown[skill]) skillBreakdown[skill] = { earned: 0, possible: 0 };

      const userAns = String(answerMap[String(q.id)] || '').trim();
      const expected = String(q.correct_answer || '').trim();
      const isObjective = q.question_type === 'Multiple Choice' || q.question_type === 'Fill in the Blank';

      if (isObjective) {
        objectivePossible += weight;
        skillBreakdown[skill].possible += weight;
        if (expected) {
          answerKey[String(q.id)] = expected;
        }
        if (expected && userAns.toLowerCase() === expected.toLowerCase()) {
          objectiveEarned += weight;
          skillBreakdown[skill].earned += weight;
        }
      } else {
        skillBreakdown[skill].possible += weight;
        subjectiveEntries.push(
          `[Q${q.question_order} · ${q.question_type} · ${skill} · ${weight} pts]\nPrompt: ${q.prompt}\nAnswer: ${userAns || '(No answer submitted)'}`
        );
      }
    }

    const hasSubjective = subjectiveEntries.length > 0;
    const finalStatus: 'graded' | 'needs_grading' = hasSubjective ? 'needs_grading' : 'graded';
    const totalScore =
      objectivePossible > 0
        ? Math.round((objectiveEarned / objectivePossible) * 100)
        : hasSubjective
        ? null
        : 100;
    const nextAttempts = prevAttempts + 1;
    const passed = totalScore !== null ? totalScore >= passingScore : false;

    await pool.query(
      `INSERT INTO student_exam_drafts (student_email, section_id, answers_json, status, total_score, attempts_used, skill_breakdown_json, expires_at, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON DUPLICATE KEY UPDATE
         answers_json = VALUES(answers_json),
         status = VALUES(status),
         total_score = VALUES(total_score),
         attempts_used = VALUES(attempts_used),
         skill_breakdown_json = VALUES(skill_breakdown_json),
         expires_at = NULL`,
      [
        email,
        sectionId,
        JSON.stringify(answerMap),
        finalStatus,
        totalScore,
        nextAttempts,
        JSON.stringify(skillBreakdown),
        institutionId,
      ]
    );

    // Route subjective exam answers into Teacher Grading Queue (student_submissions)
    if (hasSubjective) {
      const [learnerRows]: any = await pool.query(
        'SELECT learner_id, name, avatar, class_name FROM learners WHERE institution_id = ? AND email = ? LIMIT 1',
        [institutionId, email]
      );
      const learner = learnerRows[0];
      const classCode = learner?.class_name || sec.program_code || 'GE-A1';
      await pool.query(
        `INSERT INTO student_submissions
         (student_id_code, student_name, student_email, student_avatar, class_code, task_title, task_type, submitted_at_label, status, current_score, max_score, direct_answer, notes, exam_section_id, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, 'Interactive Exam (Subjective)', 'Baru saja', 'Pending', NULL, 100, ?, ?, ?, ?)`,
        [
          learner?.learner_id || 'STU-EXAM',
          learner?.name || name,
          email,
          learner?.avatar || '/image/avatar-rina.png',
          classCode,
          `${sec.title} (Attempt #${nextAttempts})`,
          subjectiveEntries.join('\n\n---\n\n'),
          isLate ? 'Submitted after time limit (auto-submitted).' : '',
          sectionId,
          institutionId,
        ]
      );
    }

    const deadlinePassed = Boolean(sec.deadline_at && Date.now() >= new Date(sec.deadline_at).getTime());
    const canRevealAnswers =
      (reviewPolicy === 'full_review' && (maxAttempts === 0 || nextAttempts >= maxAttempts)) ||
      (reviewPolicy === 'after_deadline' && deadlinePassed);

    res.json(
      ApiResponse.ok(
        {
          sectionId: String(sectionId),
          status: finalStatus,
          totalScore,
          passingScore,
          passed,
          hasSubjective,
          isLate,
          attemptsUsed: nextAttempts,
          maxAttempts,
          reviewPolicy,
          answerKey: canRevealAnswers ? answerKey : undefined,
          skillBreakdown,
        },
        hasSubjective
          ? 'Exam submitted. Subjective responses have been routed to your teacher for grading.'
          : 'Exam submitted and scored successfully'
      )
    );
  }),

  getSkillProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const report = await buildGradeReport(institutionId, [email]);
    const mine = report[0];
    const result =
      mine?.skills ||
      CORE_SKILLS.map((skill) => ({
        skill,
        earned: 0,
        possible: 0,
        percentage: 0,
        isClassFocus: false,
        classSkillFocus: null,
        className: '',
      }));
    res.json(ApiResponse.ok(result, '6-Skill progress retrieved'));
  }),

  getAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    let userId = req.user?.id;
    if (!userId && email) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [email]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    const announcements = await announcementService.listForStudent({
      studentEmail: email,
      userId,
      institutionId,
    });
    res.json(ApiResponse.ok(announcements, 'Student announcements retrieved'));
  }),

  getAnnouncementUnreadCount: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    let userId = req.user?.id;
    if (!userId && email) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [email]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    const unreadCount = await announcementService.getUnreadCountForStudent({
      studentEmail: email,
      userId,
      institutionId,
    });
    res.json(ApiResponse.ok({ unreadCount }, 'Student unread announcement count retrieved'));
  }),

  markAnnouncementRead: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const annId = Number(req.params.id);
    if (!Number.isFinite(annId) || annId <= 0) {
      throw ApiError.badRequest('Invalid announcement ID.');
    }
    let userId = req.user?.id;
    if (!userId && email) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [email]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    if (!userId) {
      throw ApiError.unauthorized('Unable to resolve student account for read receipt.');
    }
    const result = await announcementService.markRead(annId, userId, institutionId, true);
    res.json(ApiResponse.ok(result, 'Announcement marked as read'));
  }),

  markAllAnnouncementsRead: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    let userId = req.user?.id;
    if (!userId && email) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [email]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    if (!userId) {
      throw ApiError.unauthorized('Unable to resolve student account for read receipts.');
    }

    let ids: number[] = Array.isArray(req.body?.ids)
      ? req.body.ids.map((v: any) => Number(v)).filter((n: number) => Number.isFinite(n) && n > 0)
      : [];

    if (ids.length === 0) {
      const visible = await announcementService.listForStudent({
        studentEmail: email,
        userId,
        institutionId,
      });
      ids = visible
        .map((a: { id: string }) => Number(a.id))
        .filter((n: number) => Number.isFinite(n) && n > 0);
    }

    const result = await announcementService.markAllRead(ids, userId, institutionId, true);
    res.json(ApiResponse.ok(result, 'All announcements marked as read'));
  }),

  getSmfSurveys: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [surveyRows]: any = await pool.query(
      `SELECT id, program_code, instrument, scores_json, reflection_note, created_at
       FROM smf_survey_responses
       WHERE institution_id = ? AND student_email = ?
       ORDER BY id DESC LIMIT 50`,
      [institutionId, email]
    );
    const [quizRows]: any = await pool.query(
      'SELECT score FROM student_quiz_attempts WHERE institution_id = ? AND student_email = ?',
      [institutionId, email]
    );
    const [examRows]: any = await pool.query(
      "SELECT total_score FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND status IN ('submitted', 'graded')",
      [institutionId, email]
    );
    const [subRows]: any = await pool.query(
      'SELECT current_score FROM student_submissions WHERE institution_id = ? AND student_email = ? AND current_score IS NOT NULL',
      [institutionId, email]
    );

    const avgOf = (vals: number[]) =>
      vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

    const extractFinite = (rows: any[], field: string) =>
      rows
        .map((r: any) => (r[field] !== null && r[field] !== undefined ? Number(r[field]) : NaN))
        .filter((n: number) => Number.isFinite(n));

    const quizNums = extractFinite(quizRows, 'score');
    const testNums = extractFinite(examRows, 'total_score');
    const assignNums = extractFinite(subRows, 'current_score');

    const quizAvg = avgOf(quizNums);
    const testAvg = avgOf(testNums);
    const assignmentAvg = avgOf(assignNums);

    const activeAvgs: number[] = [];
    if (quizNums.length > 0) activeAvgs.push(quizAvg);
    if (testNums.length > 0) activeAvgs.push(testAvg);
    if (assignNums.length > 0) activeAvgs.push(assignmentAvg);
    const moelasOverallPct = activeAvgs.length > 0 ? avgOf(activeAvgs) : 0;

    const surveys = surveyRows.map((r: any) => {
      let scores: Record<string, number> = {};
      try {
        scores = JSON.parse(r.scores_json || '{}');
      } catch {}
      return {
        id: String(r.id),
        programCode: r.program_code,
        instrument: r.instrument,
        scores,
        reflectionNote: r.reflection_note || '',
        createdAt: r.created_at,
      };
    });

    res.json(
      ApiResponse.ok(
        {
          personalMoelas: {
            quizAvg,
            testAvg,
            assignmentAvg,
            overallPct: moelasOverallPct,
            overall5Scale: Number(((moelasOverallPct / 100) * 5).toFixed(1)),
          },
          surveys,
        },
        'Student SMF data retrieved'
      )
    );
  }),

  submitSmfSurvey: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const { instrument, programCode, scores, reflectionNote } = req.body || {};
    if (instrument !== 'FUSPOEL' && instrument !== 'OSEL_OSE') {
      throw ApiError.badRequest('instrument must be FUSPOEL or OSEL_OSE');
    }
    if (!scores || typeof scores !== 'object') {
      throw ApiError.badRequest('scores object is required');
    }
    const cleanScores: Record<string, number> = {};
    for (const [k, v] of Object.entries(scores)) {
      const num = Math.min(5, Math.max(1, Number(v) || 3));
      cleanScores[k] = Number(num.toFixed(1));
    }
    const [result]: any = await pool.query(
      `INSERT INTO smf_survey_responses (student_email, student_name, program_code, instrument, scores_json, reflection_note, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [email, name, programCode || 'SHINE', instrument, JSON.stringify(cleanScores), reflectionNote || null, institutionId]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          instrument,
          programCode: programCode || 'SHINE',
          scores: cleanScores,
          reflectionNote: reflectionNote || '',
        },
        `${instrument} survey submitted successfully`
      )
    );
  }),

  getAttendance: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      `SELECT id, class_code, class_name, session_date, status, notes, recorded_by, created_at
       FROM attendances
       WHERE institution_id = ? AND student_email = ?
       ORDER BY session_date DESC, id DESC LIMIT 100`,
      [institutionId, email]
    );
    const total = rows.length;
    const presentOrLate = rows.filter((r: any) => r.status === 'Present' || r.status === 'Late').length;
    const rate = total > 0 ? Math.round((presentOrLate / total) * 100) : 100;
    res.json(
      ApiResponse.ok(
        {
          rate,
          totalSessions: total,
          presentCount: rows.filter((r: any) => r.status === 'Present').length,
          lateCount: rows.filter((r: any) => r.status === 'Late').length,
          absentCount: rows.filter((r: any) => r.status === 'Absent').length,
          records: rows.map((r: any) => ({
            id: String(r.id),
            classCode: r.class_code,
            className: r.class_name,
            sessionDate: r.session_date,
            status: r.status,
            notes: r.notes || '',
            recordedBy: r.recorded_by || '',
          })),
        },
        'Student attendance retrieved'
      )
    );
  }),

  getDiscussions: asyncHandler(async (req: Request, res: Response) => {
    const { institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      `SELECT id, program, class_code, unit_title, author_name, author_role, author_email, title, content, parent_id, created_at
       FROM course_discussions
       WHERE institution_id = ?
       ORDER BY id DESC LIMIT 200`,
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((d: any) => ({
          id: String(d.id),
          program: d.program,
          classCode: d.class_code || '',
          unitTitle: d.unit_title || '',
          authorName: d.author_name,
          authorRole: d.author_role,
          authorEmail: d.author_email,
          title: d.title || '',
          content: d.content,
          parentId: d.parent_id ? String(d.parent_id) : null,
          createdAt: d.created_at,
        })),
        'Course discussions retrieved'
      )
    );
  }),

  createDiscussion: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const { program, classCode, unitTitle, title, content, parentId } = req.body || {};
    if (!content || !String(content).trim()) {
      throw ApiError.badRequest('Discussion content is required');
    }
    const [result]: any = await pool.query(
      `INSERT INTO course_discussions
         (program, class_code, unit_title, author_name, author_role, author_email, title, content, parent_id, institution_id)
       VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, ?)`,
      [
        program || 'General English',
        classCode || null,
        unitTitle || null,
        name,
        email,
        title ? String(title).trim() : null,
        String(content).trim(),
        parentId ? Number(parentId) : null,
        institutionId,
      ]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          program: program || 'General English',
          classCode: classCode || '',
          unitTitle: unitTitle || '',
          authorName: name,
          authorRole: 'student',
          authorEmail: email,
          title: title ? String(title).trim() : '',
          content: String(content).trim(),
          parentId: parentId ? String(parentId) : null,
          createdAt: new Date().toISOString(),
        },
        'Discussion post created'
      )
    );
  }),

  getSmfRequirements: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const result = await smfEarlyWarningService.computeEarlyWarnings({
      institutionId,
      studentEmail: email,
    });
    const mine = result.items[0] || null;
    res.json(
      ApiResponse.ok(
        {
          profile: mine,
          mandatoryFeedbackRequired: mine ? !mine.breakdown.mandatoryFeedbackDone : true,
          liveProofRequired: mine
            ? mine.breakdown.liveProofsVerified === 0 && mine.breakdown.liveProofsPending === 0
            : true,
          logbookRequired: mine ? mine.breakdown.logbooksSubmitted === 0 : true,
        },
        'Student SMF requirements retrieved'
      )
    );
  }),

  getLogbooks: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const rows = await smfEarlyWarningService.listLogbooks(email, institutionId);
    res.json(ApiResponse.ok(rows, 'Student logbooks retrieved'));
  }),

  createLogbook: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const created = await smfEarlyWarningService.createLogbook({
      studentEmail: email,
      studentName: name,
      classCode: req.body.classCode,
      program: req.body.program,
      sessionDate: req.body.sessionDate,
      topic: req.body.topic,
      reflection: req.body.reflection,
      durationMinutes: req.body.durationMinutes,
      institutionId,
    });
    res.status(201).json(ApiResponse.created(created, 'Logbook entry saved'));
  }),

  getLiveClassProofs: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const rows = await smfEarlyWarningService.listLiveClassProofs({
      institutionId,
      studentEmail: email,
    });
    res.json(ApiResponse.ok(rows, 'Student live class proofs retrieved'));
  }),

  createLiveClassProof: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const created = await smfEarlyWarningService.createLiveClassProof({
      studentEmail: email,
      studentName: name,
      classCode: req.body.classCode,
      className: req.body.className,
      sessionDate: req.body.sessionDate,
      proofType: req.body.proofType,
      fileId: req.body.fileId,
      proofUrl: req.body.proofUrl,
      note: req.body.note,
      institutionId,
    });
    res.status(201).json(ApiResponse.created(created, 'Live class attendance proof submitted'));
  }),

  getEtalksActivities: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [activities, smf] = await Promise.all([
      smfEarlyWarningService.listEtalksActivities(email, institutionId),
      smfEarlyWarningService.computeEarlyWarnings({ institutionId, studentEmail: email }),
    ]);
    res.json(
      ApiResponse.ok(
        {
          activities,
          etalksCount: activities.length,
          profile: smf.items[0] || null,
        },
        'E-Talks activities retrieved'
      )
    );
  }),

  recordEtalksActivity: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const activity = await smfEarlyWarningService.recordEtalksActivity({
      studentEmail: email,
      studentName: name,
      sessionId: req.body.sessionId,
      sessionTitle: req.body.sessionTitle,
      actionType: req.body.actionType,
      note: req.body.note,
      institutionId,
    });
    const [activities, smf] = await Promise.all([
      smfEarlyWarningService.listEtalksActivities(email, institutionId),
      smfEarlyWarningService.computeEarlyWarnings({ institutionId, studentEmail: email }),
    ]);
    res.status(201).json(
      ApiResponse.created(
        {
          activity,
          etalksCount: activities.length,
          profile: smf.items[0] || null,
        },
        'E-Talks activity recorded'
      )
    );
  }),

  getCredentials: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [reportData, issued] = await Promise.all([
      reportCertificateService.buildLearnerReports({ institutionId, studentEmail: email }),
      reportCertificateService.listIssuedDocuments({ institutionId, studentEmail: email }),
    ]);
    res.json(
      ApiResponse.ok(
        {
          report: reportData.items[0] || null,
          branding: reportData.branding,
          issued,
        },
        'Student credentials and academic report retrieved'
      )
    );
  }),

  selfIssueCredential: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const documentType = req.body?.documentType === 'raport' ? 'raport' : 'certificate';
    const issued = await reportCertificateService.issueDocument({
      studentEmail: email,
      documentType,
      periodLabel: req.body?.periodLabel,
      overrideEligibility: false,
      issuedBy: `${name} (Self-Issued)`,
      institutionId,
    });
    res.status(201).json(ApiResponse.created(issued, 'Official credential generated'));
  }),

  // RFC 5545 .ics iCalendar Export (Google / Apple / Outlook Calendar compatible)
  exportCalendarIcs: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [schedules]: any = await pool.query(
      'SELECT id, class_code, class_name, program, topic, day_label, time_slot, room_platform, meeting_link FROM teaching_schedules WHERE institution_id = ? ORDER BY id ASC LIMIT 100',
      [institutionId]
    );
    const [assessments]: any = await pool.query(
      'SELECT id, title, type, class_name, due_date FROM assessments WHERE institution_id = ? ORDER BY id ASC LIMIT 100',
      [institutionId]
    );

    const escapeIcs = (str: string) =>
      String(str || '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');

    const pad = (n: number) => String(n).padStart(2, '0');
    const formatUtcStamp = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;

    const nowStamp = formatUtcStamp(new Date());
    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ELINGWAY//Digital English Village LMS//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:ELINGWAY Learning Schedule',
    ];

    const baseDate = new Date();
    baseDate.setHours(9, 0, 0, 0);

    for (const s of schedules || []) {
      const start = new Date(baseDate.getTime() + 86400000);
      const end = new Date(start.getTime() + 90 * 60000);
      const summary = `${s.class_name || s.class_code || 'Live Class'} — ${s.topic || s.program || 'English Session'}`;
      const desc = `Day: ${s.day_label || 'Scheduled'} | Time: ${s.time_slot || 'TBD'}${
        s.meeting_link ? ` | Join: ${s.meeting_link}` : ''
      }`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:elingway-sched-${s.id}-${institutionId}@elingway.id`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${formatUtcStamp(start)}`,
        `DTEND:${formatUtcStamp(end)}`,
        `SUMMARY:${escapeIcs(summary)}`,
        `LOCATION:${escapeIcs(s.room_platform || 'Elingway Live Room')}`,
        `DESCRIPTION:${escapeIcs(desc)}`,
        'END:VEVENT'
      );
    }

    for (const a of assessments || []) {
      const parsed = a.due_date ? new Date(a.due_date) : null;
      const dt = parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date(baseDate.getTime() + 3 * 86400000);
      const end = new Date(dt.getTime() + 60 * 60000);
      lines.push(
        'BEGIN:VEVENT',
        `UID:elingway-assess-${a.id}-${institutionId}@elingway.id`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${formatUtcStamp(dt)}`,
        `DTEND:${formatUtcStamp(end)}`,
        `SUMMARY:${escapeIcs(`[${a.type || 'Assessment'}] ${a.title}`)}`,
        `DESCRIPTION:${escapeIcs(`Class: ${a.class_name || 'All Classes'} | Learner: ${email}`)}`,
        'END:VEVENT'
      );
    }

    lines.push('END:VCALENDAR');
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="elingway-schedule.ics"');
    res.status(200).send(lines.join('\r\n'));
  }),

  // Gamified Comprehension: Live scores & Institution Leaderboard
  getGamifiedStats: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [[myRows], [leaderRows]]: any = await Promise.all([
      pool.query(
        `SELECT game_key, unit_title, best_score, stars, attempts, updated_at
         FROM student_game_scores
         WHERE institution_id = ? AND LOWER(student_email) = LOWER(?)`,
        [institutionId, email]
      ),
      pool.query(
        `SELECT student_email, MAX(student_name) AS student_name,
                SUM(best_score) AS total_points,
                ROUND(AVG(best_score)) AS avg_score,
                SUM(stars) AS total_stars,
                COUNT(*) AS games_completed
         FROM student_game_scores
         WHERE institution_id = ?
         GROUP BY student_email
         ORDER BY total_points DESC, avg_score DESC
         LIMIT 10`,
        [institutionId]
      ),
    ]);

    res.json(
      ApiResponse.ok(
        {
          scores: myRows.map((r: any) => ({
            gameKey: r.game_key,
            unitTitle: r.unit_title,
            bestScore: Number(r.best_score || 0),
            stars: Number(r.stars || 0),
            attempts: Number(r.attempts || 0),
            updatedAt: r.updated_at,
          })),
          leaderboard: leaderRows.map((r: any, idx: number) => ({
            rank: idx + 1,
            studentName: r.student_name,
            isCurrentUser: String(r.student_email || '').toLowerCase() === email.toLowerCase(),
            totalPoints: Number(r.total_points || 0),
            avgScore: Number(r.avg_score || 0),
            totalStars: Number(r.total_stars || 0),
            gamesCompleted: Number(r.games_completed || 0),
          })),
        },
        'Gamified comprehension progress retrieved'
      )
    );
  }),

  saveGamifiedScore: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const gameKey = String(req.body?.gameKey || '').trim().slice(0, 80);
    const unitTitle = String(req.body?.unitTitle || 'Unit 3: Campus Life').trim().slice(0, 180);
    const score = Math.max(0, Math.min(100, Math.round(Number(req.body?.score ?? 0))));
    if (!gameKey) {
      throw ApiError.badRequest('gameKey is required.');
    }
    const stars = score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0;

    await pool.query(
      `INSERT INTO student_game_scores (student_email, student_name, game_key, unit_title, best_score, stars, attempts, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         student_name = VALUES(student_name),
         best_score = GREATEST(best_score, VALUES(best_score)),
         stars = GREATEST(stars, VALUES(stars)),
         attempts = attempts + 1,
         updated_at = CURRENT_TIMESTAMP`,
      [email, name, gameKey, unitTitle, score, stars, institutionId]
    );

    res.status(201).json(
      ApiResponse.created({ gameKey, score, stars }, 'Game score saved')
    );
  }),

  // 1-on-1 Tutor Mentoring Bookings
  getTutorBookings: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      `SELECT id, tutor_name, tutor_email, preferred_date, preferred_time, topic, notes, status, created_at
       FROM tutor_booking_requests
       WHERE institution_id = ? AND LOWER(student_email) = LOWER(?)
       ORDER BY id DESC LIMIT 30`,
      [institutionId, email]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          tutorName: r.tutor_name,
          tutorEmail: r.tutor_email,
          preferredDate: r.preferred_date,
          preferredTime: r.preferred_time,
          topic: r.topic,
          notes: r.notes || '',
          status: r.status,
          createdAt: r.created_at,
        })),
        'Tutor mentoring bookings retrieved'
      )
    );
  }),

  createTutorBooking: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const tutorName = String(req.body?.tutorName || '').trim().slice(0, 255);
    const tutorEmail = String(req.body?.tutorEmail || '').trim().slice(0, 255) || null;
    const preferredDate = String(req.body?.preferredDate || '').trim().slice(0, 40);
    const preferredTime = String(req.body?.preferredTime || '').trim().slice(0, 40);
    const topic = String(req.body?.topic || '').trim().slice(0, 255);
    const notes = String(req.body?.notes || '').trim().slice(0, 1000);

    if (!tutorName || !preferredDate || !preferredTime || topic.length < 3) {
      throw ApiError.badRequest('Tutor name, date, time, and topic (min 3 chars) are required.');
    }

    const [ins]: any = await pool.query(
      `INSERT INTO tutor_booking_requests
         (student_email, student_name, tutor_name, tutor_email, preferred_date, preferred_time, topic, notes, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Requested', ?)`,
      [email, name, tutorName, tutorEmail, preferredDate, preferredTime, topic, notes, institutionId]
    );

    res.status(201).json(
      ApiResponse.created(
        { id: String(ins.insertId), tutorName, preferredDate, preferredTime, topic, status: 'Requested' },
        '1-on-1 mentoring session requested'
      )
    );
  }),

  // Group Assignment Peer Evaluations
  getPeerEvaluations: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const assignmentKey = String(req.query.assignmentKey || 'group-unit3').trim().slice(0, 120);
    const [rows]: any = await pool.query(
      `SELECT id, peer_name, assignment_key, collaboration_score, quality_score, timeliness_score, comment, updated_at
       FROM student_peer_evaluations
       WHERE institution_id = ? AND LOWER(evaluator_email) = LOWER(?) AND assignment_key = ?
       ORDER BY id DESC LIMIT 30`,
      [institutionId, email, assignmentKey]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          peerName: r.peer_name,
          assignmentKey: r.assignment_key,
          collaborationScore: Number(r.collaboration_score || 5),
          qualityScore: Number(r.quality_score || 5),
          timelinessScore: Number(r.timeliness_score || 5),
          comment: r.comment || '',
          updatedAt: r.updated_at,
        })),
        'Peer evaluations retrieved'
      )
    );
  }),

  submitPeerEvaluation: asyncHandler(async (req: Request, res: Response) => {
    const { email, name, institutionId } = resolveStudentIdentity(req);
    const peerName = String(req.body?.peerName || '').trim().slice(0, 255);
    const assignmentKey = String(req.body?.assignmentKey || 'group-unit3').trim().slice(0, 120);
    const collaborationScore = Math.max(1, Math.min(5, Math.round(Number(req.body?.collaborationScore ?? 5))));
    const qualityScore = Math.max(1, Math.min(5, Math.round(Number(req.body?.qualityScore ?? 5))));
    const timelinessScore = Math.max(1, Math.min(5, Math.round(Number(req.body?.timelinessScore ?? 5))));
    const comment = String(req.body?.comment || '').trim().slice(0, 1000);

    if (!peerName) {
      throw ApiError.badRequest('peerName is required.');
    }

    await pool.query(
      `INSERT INTO student_peer_evaluations
         (evaluator_email, evaluator_name, peer_name, assignment_key, collaboration_score, quality_score, timeliness_score, comment, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         collaboration_score = VALUES(collaboration_score),
         quality_score = VALUES(quality_score),
         timeliness_score = VALUES(timeliness_score),
         comment = VALUES(comment),
         updated_at = CURRENT_TIMESTAMP`,
      [email, name, peerName, assignmentKey, collaborationScore, qualityScore, timelinessScore, comment, institutionId]
    );

    res.status(201).json(
      ApiResponse.created(
        { peerName, assignmentKey, collaborationScore, qualityScore, timelinessScore, comment },
        'Peer evaluation saved'
      )
    );
  }),
};
