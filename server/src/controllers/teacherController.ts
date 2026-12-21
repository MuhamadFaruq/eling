import { Request, Response } from 'express';
import { pool, withTransaction } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { buildGradeReport } from '../services/gradeReportService.ts';
import { announcementService } from '../services/announcementService.ts';

function resolveInstitutionId(req: Request): number {
  return req.user?.institutionId || 1;
}

function getTutorEmailScope(req: Request): string | null {
  return req.user?.role === 'tutor' ? req.user.email : null;
}

async function assertTutorOwnsClass(req: Request, institutionId: number, classCode: string) {
  const tutorEmail = getTutorEmailScope(req);
  if (!tutorEmail) return;
  const [rows]: any = await pool.query(
    'SELECT id FROM teacher_classes WHERE institution_id = ? AND class_code = ? AND tutor_email = ? LIMIT 1',
    [institutionId, classCode, tutorEmail]
  );
  if (rows.length === 0) {
    throw ApiError.forbidden('You are not assigned to this class.');
  }
}

function mapClassRow(c: any) {
  return {
    id: String(c.id),
    classCode: c.class_code,
    className: c.class_name,
    program: c.program,
    scheduleDay: c.schedule_day,
    scheduleTime: c.schedule_time,
    mode: c.mode,
    enrolledCount: c.enrolled_count,
    capacity: c.capacity,
    averageScore: c.average_score,
    syllabusProgress: c.syllabus_progress,
    activeModules: c.active_modules,
    meetingLink: c.meeting_url || c.meeting_link || '',
  };
}

function asIsoDate(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

async function loadScheduleMeta(institutionId: number) {
  const [classRows]: any = await pool.query(
    'SELECT class_code, schedule_date FROM classes WHERE institution_id = ?',
    [institutionId]
  );
  const [pendingRows]: any = await pool.query(
    `SELECT class_code, COUNT(*) AS cnt
     FROM student_submissions
     WHERE institution_id = ? AND status = 'Pending'
     GROUP BY class_code`,
    [institutionId]
  );
  const dates = new Map<string, string | null>();
  for (const row of classRows) {
    dates.set(String(row.class_code || '').toLowerCase(), asIsoDate(row.schedule_date));
  }
  const pending = new Map<string, number>();
  for (const row of pendingRows) {
    pending.set(String(row.class_code || '').toLowerCase(), Number(row.cnt || 0));
  }
  return { dates, pending };
}

function mapScheduleRow(
  s: any,
  meta?: { dates: Map<string, string | null>; pending: Map<string, number> }
) {
  const code = String(s.class_code || '').toLowerCase();
  return {
    id: String(s.id),
    className: s.class_name,
    classCode: s.class_code,
    program: s.program,
    topic: s.topic,
    time: s.time_slot,
    day: s.day_label,
    roomPlatform: s.room_platform,
    meetingLink: s.meeting_link,
    enrolledStudents: s.enrolled_students,
    status: s.status,
    scheduleDate: meta?.dates.get(code) || null,
    pendingCount: meta?.pending.get(code) || 0,
  };
}

function mapSubmissionRow(sub: any) {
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
    studentAvatar: sub.student_avatar || '/image/avatar-rina.png',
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
    aiFeedbackDraft: sub.ai_feedback_draft || undefined,
    aiFeedbackStatus: sub.ai_feedback_status || 'none',
    rubricId: sub.rubric_id ? Number(sub.rubric_id) : undefined,
    rubricScores,
    examSectionId: sub.exam_section_id ? String(sub.exam_section_id) : undefined,
    fileAttachment: sub.file_attachment || undefined,
    fileId: sub.file_id || undefined,
    gradedBy: sub.graded_by || undefined,
  };
}

function mapFeedbackRow(f: any) {
  return {
    id: String(f.id),
    student: f.student_name,
    studentEmail: f.student_email,
    avatar: f.student_avatar || '/image/avatar-rina.png',
    class: f.class_code,
    category: f.category,
    text: f.feedback_text,
    date: f.date_label,
    status: f.status,
    authorName: f.author_name,
    authorRole: f.author_role,
    authorAvatar: f.author_avatar,
  };
}

function mapStudentRow(s: any) {
  return {
    id: String(s.id),
    name: s.name,
    email: s.email,
    avatar: s.avatar || '/image/avatar-rina.png',
    studentId: s.student_id_code,
    classCode: s.class_code,
    program: s.program,
    attendanceRate: s.attendance_rate,
    averageScore: s.average_score,
    completedTasks: s.completed_tasks,
    totalTasks: s.total_tasks,
    lastActive: s.last_active,
    status: s.status,
  };
}

function mapMaterialRow(m: any) {
  return {
    id: String(m.id),
    title: m.title,
    program: m.program,
    classCode: m.class_code,
    type: m.material_type,
    size: m.file_size,
    updatedAt: m.updated_label,
    iconType: m.icon_type,
    downloads: m.downloads,
    fileId: m.file_id || undefined,
  };
}

export const teacherController = {
  getDashboard: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);

    const classWhere = tutorEmail ? 'institution_id = ? AND tutor_email = ?' : 'institution_id = ?';
    const classParams = tutorEmail ? [institutionId, tutorEmail] : [institutionId];
    const ownedClassSubquery = 'SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?';

    const [classRows]: any = await pool.query(
      `SELECT COUNT(*) as totalClasses, COALESCE(SUM(enrolled_count), 0) as totalEnrolled FROM teacher_classes WHERE ${classWhere}`,
      classParams
    );
    const [studentCountRows]: any = await pool.query(
      tutorEmail
        ? `SELECT COUNT(*) as rosterCount, COALESCE(ROUND(AVG(attendance_rate)), 0) as avgAttendance
           FROM teacher_students WHERE institution_id = ? AND class_code IN (${ownedClassSubquery})`
        : 'SELECT COUNT(*) as rosterCount, COALESCE(ROUND(AVG(attendance_rate)), 0) as avgAttendance FROM teacher_students WHERE institution_id = ?',
      tutorEmail ? [institutionId, institutionId, tutorEmail] : [institutionId]
    );
    const [pendingRows]: any = await pool.query(
      tutorEmail
        ? `SELECT COUNT(*) as pendingCount FROM student_submissions WHERE institution_id = ? AND status = 'Pending' AND class_code IN (${ownedClassSubquery})`
        : "SELECT COUNT(*) as pendingCount FROM student_submissions WHERE institution_id = ? AND status = 'Pending'",
      tutorEmail ? [institutionId, institutionId, tutorEmail] : [institutionId]
    );
    const [scheduleCountRows]: any = await pool.query(
      `SELECT COUNT(*) as totalSchedules FROM teaching_schedules WHERE ${classWhere}`,
      classParams
    );
    const [scheduleRows]: any = await pool.query(
      `SELECT * FROM teaching_schedules WHERE ${classWhere} ORDER BY id ASC LIMIT 200`,
      classParams
    );
    const [submissionRows]: any = await pool.query(
      tutorEmail
        ? `SELECT * FROM student_submissions WHERE institution_id = ? AND class_code IN (${ownedClassSubquery}) ORDER BY id DESC LIMIT 10`
        : 'SELECT * FROM student_submissions WHERE institution_id = ? ORDER BY id DESC LIMIT 10',
      tutorEmail ? [institutionId, institutionId, tutorEmail] : [institutionId]
    );

    const totalClasses = Number(classRows[0]?.totalClasses || 0);
    const totalStudents = Math.max(Number(classRows[0]?.totalEnrolled || 0), Number(studentCountRows[0]?.rosterCount || 0));
    const avgAttendance = Number(studentCountRows[0]?.avgAttendance || 0);
    const pendingCount = Number(pendingRows[0]?.pendingCount || 0);
    const weeklyHours = Number(scheduleCountRows[0]?.totalSchedules || 0) * 2;
    const monthlyHours = weeklyHours * 4;

    const scheduleMeta = await loadScheduleMeta(institutionId);

    const kpis = [
      { id: '1', label: 'Active Classes', value: `${totalClasses} Classes`, change: '+1 this semester', isPositive: true, iconName: 'calendar' },
      { id: '2', label: 'Total Assigned Students', value: `${totalStudents} Students`, change: `${avgAttendance}% engagement rate`, isPositive: true, iconName: 'users' },
      { id: '3', label: 'Pending Grading', value: `${pendingCount} Tasks`, change: pendingCount > 0 ? `${Math.min(pendingCount, 4)} urgent today` : 'All graded', isPositive: pendingCount === 0, iconName: 'checkSquare' },
      { id: '4', label: 'Teaching Hours / Month', value: `${monthlyHours} Hrs`, change: `${weeklyHours} hrs scheduled / wk`, isPositive: true, iconName: 'clock' },
    ];

    res.json(
      ApiResponse.ok(
        {
          kpis,
          schedules: scheduleRows.map((row: any) => mapScheduleRow(row, scheduleMeta)),
          submissions: submissionRows.map(mapSubmissionRow),
        },
        'Teacher dashboard retrieved successfully'
      )
    );
  }),

  getClasses: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const [rows]: any = await pool.query(
      tutorEmail
        ? `SELECT tc.*, COALESCE(MAX(c.meeting_url), MAX(ts.meeting_link), '') AS meeting_url
           FROM teacher_classes tc
           LEFT JOIN classes c ON c.institution_id = tc.institution_id
             AND (c.class_code COLLATE utf8mb4_unicode_ci = tc.class_code COLLATE utf8mb4_unicode_ci
               OR c.name COLLATE utf8mb4_unicode_ci = tc.class_name COLLATE utf8mb4_unicode_ci)
           LEFT JOIN teaching_schedules ts ON ts.institution_id = tc.institution_id
             AND ts.class_code COLLATE utf8mb4_unicode_ci = tc.class_code COLLATE utf8mb4_unicode_ci
           WHERE tc.institution_id = ? AND tc.tutor_email = ?
           GROUP BY tc.id ORDER BY tc.id ASC LIMIT 200`
        : `SELECT tc.*, COALESCE(MAX(c.meeting_url), MAX(ts.meeting_link), '') AS meeting_url
           FROM teacher_classes tc
           LEFT JOIN classes c ON c.institution_id = tc.institution_id
             AND (c.class_code COLLATE utf8mb4_unicode_ci = tc.class_code COLLATE utf8mb4_unicode_ci
               OR c.name COLLATE utf8mb4_unicode_ci = tc.class_name COLLATE utf8mb4_unicode_ci)
           LEFT JOIN teaching_schedules ts ON ts.institution_id = tc.institution_id
             AND ts.class_code COLLATE utf8mb4_unicode_ci = tc.class_code COLLATE utf8mb4_unicode_ci
           WHERE tc.institution_id = ?
           GROUP BY tc.id ORDER BY tc.id ASC LIMIT 200`,
      tutorEmail ? [institutionId, tutorEmail] : [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapClassRow), 'Teacher classes retrieved successfully'));
  }),

  updateClassProgress: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const { id } = req.params;
    const { syllabusProgress } = req.body;
    const author = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const [existing]: any = await pool.query(
      tutorEmail
        ? 'SELECT * FROM teacher_classes WHERE id = ? AND institution_id = ? AND tutor_email = ? LIMIT 1'
        : 'SELECT * FROM teacher_classes WHERE id = ? AND institution_id = ? LIMIT 1',
      tutorEmail ? [id, institutionId, tutorEmail] : [id, institutionId]
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Class not found or not assigned to you');
    }

    await pool.query(
      'UPDATE teacher_classes SET syllabus_progress = ? WHERE id = ? AND institution_id = ?',
      [syllabusProgress, id, institutionId]
    );
    const [updated]: any = await pool.query(
      'SELECT * FROM teacher_classes WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: author,
      userRole: req.user?.role || 'tutor',
      action: 'UPDATE',
      resource: 'TEACHER_CLASSES',
      details: `Updated syllabus progress for ${existing[0].class_code} to ${syllabusProgress}%`,
      institutionId,
    });

    res.json(ApiResponse.ok(mapClassRow(updated[0]), 'Class syllabus progress updated successfully'));
  }),

  getSchedules: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const [rows]: any = await pool.query(
      tutorEmail
        ? 'SELECT * FROM teaching_schedules WHERE institution_id = ? AND tutor_email = ? ORDER BY id ASC LIMIT 200'
        : 'SELECT * FROM teaching_schedules WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      tutorEmail ? [institutionId, tutorEmail] : [institutionId]
    );
    const scheduleMeta = await loadScheduleMeta(institutionId);
    res.json(
      ApiResponse.ok(
        rows.map((row: any) => mapScheduleRow(row, scheduleMeta)),
        'Teaching schedules retrieved successfully'
      )
    );
  }),

  getSubmissions: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const conditions: string[] = ['institution_id = ?'];
    const params: any[] = [institutionId];

    if (tutorEmail) {
      conditions.push('class_code IN (SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?)');
      params.push(institutionId, tutorEmail);
    }
    if (req.query.status && req.query.status !== 'All') {
      conditions.push('status = ?');
      params.push(String(req.query.status));
    }
    if (req.query.classCode && req.query.classCode !== 'All') {
      conditions.push('class_code = ?');
      params.push(String(req.query.classCode));
    }
    if (req.query.search) {
      conditions.push('(student_name LIKE ? OR task_title LIKE ?)');
      const term = `%${String(req.query.search)}%`;
      params.push(term, term);
    }

    const whereSql = conditions.join(' AND ');

    if (!hasPagination) {
      const [rows]: any = await pool.query(
        `SELECT * FROM student_submissions WHERE ${whereSql} ORDER BY id DESC LIMIT 200`,
        params
      );
      return res.json(ApiResponse.ok(rows.map(mapSubmissionRow), 'Submissions retrieved successfully'));
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const [countRows]: any = await pool.query(
      `SELECT COUNT(*) as total FROM student_submissions WHERE ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows]: any = await pool.query(
      `SELECT * FROM student_submissions WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(
      ApiResponse.ok(rows.map(mapSubmissionRow), 'Submissions retrieved successfully', {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      })
    );
  }),

  getRubrics: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM assessment_rubrics WHERE institution_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC LIMIT 50',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => {
          let criteria: any[] = [];
          try {
            if (r.criteria_json) criteria = JSON.parse(r.criteria_json);
          } catch {}
          return {
            id: String(r.id),
            title: r.title,
            skillCategory: r.skill_category,
            cefrLevel: r.cefr_level || 'B1-B2',
            criteria,
            maxScore: Number(r.max_score || 100),
            isDefault: Boolean(r.is_default),
          };
        }),
        'Active assessment rubrics retrieved'
      )
    );
  }),

  gradeSubmission: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const { id } = req.params;
    const { score, notes, status, rubricId, rubricScores } = req.body;
    const grader = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const normalizedRubricId = rubricId ? Number(rubricId) : null;
    const normalizedRubricScoresJson =
      rubricScores && typeof rubricScores === 'object' && Object.keys(rubricScores).length > 0
        ? JSON.stringify(rubricScores)
        : null;
    const effectiveScore =
      rubricScores && typeof rubricScores === 'object' && Object.keys(rubricScores).length > 0
        ? Math.min(
            100,
            Math.max(
              0,
              Math.round(
                Object.values(rubricScores as Record<string, number>).reduce((a, b) => a + Number(b || 0), 0)
              )
            )
          )
        : Math.round(score);

    const resultRow = await withTransaction(async (conn) => {
      const [existing]: any = await conn.query(
        tutorEmail
          ? `SELECT * FROM student_submissions
             WHERE id = ? AND institution_id = ?
             AND class_code IN (SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?)
             LIMIT 1 FOR UPDATE`
          : 'SELECT * FROM student_submissions WHERE id = ? AND institution_id = ? LIMIT 1 FOR UPDATE',
        tutorEmail ? [id, institutionId, institutionId, tutorEmail] : [id, institutionId]
      );
      if (existing.length === 0) {
        throw ApiError.notFound('Submission not found or not assigned to your class');
      }

      const sub = existing[0];
      const nextStatus = status || 'Graded';

      await conn.query(
        `UPDATE student_submissions
         SET current_score = ?, notes = ?, status = ?, graded_by = ?, graded_at = NOW(), ai_feedback_status = 'approved',
             rubric_id = ?, rubric_scores_json = ?
         WHERE id = ? AND institution_id = ?`,
        [
          effectiveScore,
          notes || '',
          nextStatus,
          grader,
          normalizedRubricId,
          normalizedRubricScoresJson,
          id,
          institutionId,
        ]
      );

      // Sync subjective grade back to student_exam_drafts if this submission came from Interactive Exam
      if (sub.exam_section_id) {
        const [draftRows]: any = await conn.query(
          'SELECT id, skill_breakdown_json FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND section_id = ? LIMIT 1 FOR UPDATE',
          [institutionId, sub.student_email, Number(sub.exam_section_id)]
        );
        if (draftRows.length > 0) {
          const [qRows]: any = await conn.query(
            'SELECT question_type, skill_category, weight FROM assessment_questions WHERE section_id = ? AND institution_id = ?',
            [Number(sub.exam_section_id), institutionId]
          );
          let breakdown: Record<string, { earned: number; possible: number }> = {};
          try {
            if (draftRows[0].skill_breakdown_json) {
              breakdown = JSON.parse(draftRows[0].skill_breakdown_json);
            }
          } catch {}

          let objectiveEarned = 0;
          let objectivePossible = 0;
          let subjectivePossible = 0;
          for (const q of qRows) {
            const w = Number(q.weight || 10);
            const isObj = q.question_type === 'Multiple Choice' || q.question_type === 'Fill in the Blank';
            if (isObj) {
              objectivePossible += w;
            } else {
              subjectivePossible += w;
              const sk = String(q.skill_category || 'Writing');
              if (!breakdown[sk]) breakdown[sk] = { earned: 0, possible: w };
              breakdown[sk].earned = Math.round((w * effectiveScore) / 100);
            }
          }

          if (objectivePossible > 0) {
            for (const q of qRows) {
              const isObj = q.question_type === 'Multiple Choice' || q.question_type === 'Fill in the Blank';
              if (isObj) {
                const sk = String(q.skill_category || 'Grammar');
                if (breakdown[sk]) {
                  objectiveEarned += Number(breakdown[sk].earned || 0);
                }
              }
            }
            // Prevent double counting if multiple objective questions share the same skill key:
            // compute from unique skill buckets in breakdown minus subjective skills
            objectiveEarned = 0;
            const objSkillSet = new Set<string>();
            for (const q of qRows) {
              const isObj = q.question_type === 'Multiple Choice' || q.question_type === 'Fill in the Blank';
              if (isObj) objSkillSet.add(String(q.skill_category || 'Grammar'));
            }
            for (const sk of objSkillSet) {
              objectiveEarned += Number(breakdown[sk]?.earned || 0);
            }
          }

          const subjectiveEarned = Math.round((subjectivePossible * effectiveScore) / 100);
          const totalPossible = objectivePossible + subjectivePossible;
          const combinedScore =
            totalPossible > 0
              ? Math.round(((objectiveEarned + subjectiveEarned) / totalPossible) * 100)
              : effectiveScore;

          await conn.query(
            "UPDATE student_exam_drafts SET status = 'graded', total_score = ?, skill_breakdown_json = ? WHERE id = ?",
            [combinedScore, JSON.stringify(breakdown), draftRows[0].id]
          );
        }
      }

      const [avgRows]: any = await conn.query(
        `SELECT ROUND(AVG(current_score)) as avgScore, COUNT(*) as gradedCount
         FROM student_submissions
         WHERE institution_id = ? AND student_email = ? AND status = 'Graded' AND current_score IS NOT NULL`,
        [institutionId, sub.student_email]
      );
      if (avgRows[0]?.avgScore !== null) {
        const computedAvg = Number(avgRows[0].avgScore);
        const computedCount = Number(avgRows[0].gradedCount || 1);
        await conn.query(
          `UPDATE teacher_students
           SET average_score = ?, completed_tasks = GREATEST(completed_tasks, ?)
           WHERE institution_id = ? AND email = ?`,
          [computedAvg, computedCount, institutionId, sub.student_email]
        );
        await conn.query(
          `UPDATE learners
           SET avg_score = ?
           WHERE institution_id = ? AND (email = ? OR learner_id = ?)`,
          [computedAvg, institutionId, sub.student_email, sub.student_id_code]
        );
      }

      const [existingFb]: any = await conn.query(
        'SELECT id FROM feedbacks WHERE institution_id = ? AND submission_id = ? LIMIT 1',
        [institutionId, Number(id)]
      );
      if (existingFb.length > 0) {
        await conn.query(
          `UPDATE feedbacks
           SET status = 'Feedback Given', score = ?, max_score = ?, feedback_text = ?
           WHERE id = ? AND institution_id = ?`,
          [effectiveScore, sub.max_score || 100, notes || `Graded by ${grader}`, existingFb[0].id, institutionId]
        );
      } else {
        await conn.query(
          `INSERT INTO feedbacks
           (submission_id, learner_name, learner_id, avatar, activity_title, activity_type, program_class, submitted_at, status, score, max_score, feedback_text, institution_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Feedback Given', ?, ?, ?, ?)`,
          [
            Number(id),
            sub.student_name,
            sub.student_id_code || 'USH24-001',
            sub.student_avatar || '/image/avatar-rina.png',
            sub.task_title,
            sub.task_type || 'Assignment',
            sub.class_code,
            sub.submitted_at_label || 'Baru saja',
            effectiveScore,
            sub.max_score || 100,
            notes || `Graded by ${grader}`,
            institutionId,
          ]
        );
      }

      const [updated]: any = await conn.query(
        'SELECT * FROM student_submissions WHERE id = ? AND institution_id = ? LIMIT 1',
        [id, institutionId]
      );
      return { sub, updated: updated[0], effectiveScore };
    });

    await auditService.record({
      userId: req.user?.id,
      userName: grader,
      userRole: req.user?.role || 'tutor',
      action: 'UPDATE',
      resource: 'STUDENT_SUBMISSIONS',
      details: `Graded '${resultRow.sub.task_title}' for ${resultRow.sub.student_name} (${resultRow.effectiveScore}/${resultRow.sub.max_score})`,
      institutionId,
    });

    res.json(ApiResponse.ok(mapSubmissionRow(resultRow.updated), 'Submission graded successfully'));
  }),

  getFeedbacks: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const [rows]: any = await pool.query(
      tutorEmail
        ? `SELECT * FROM teacher_feedbacks
           WHERE institution_id = ?
           AND class_code IN (SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?)
           ORDER BY id DESC LIMIT 200`
        : 'SELECT * FROM teacher_feedbacks WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      tutorEmail ? [institutionId, institutionId, tutorEmail] : [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapFeedbackRow), 'Teacher feedbacks retrieved successfully'));
  }),

  createFeedback: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { studentName, studentEmail, studentAvatar, classCode, category, text } = req.body;
    const author = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    await assertTutorOwnsClass(req, institutionId, classCode);

    const [rosterRows]: any = await pool.query(
      `SELECT student_id_code, email, avatar, program FROM teacher_students
       WHERE institution_id = ? AND (${studentEmail ? 'email = ?' : 'name = ?'})
       LIMIT 1`,
      [institutionId, studentEmail || studentName]
    );

    const resolvedEmail = studentEmail || rosterRows[0]?.email || '';
    const resolvedAvatar = studentAvatar || rosterRows[0]?.avatar || '/image/avatar-rina.png';
    const resolvedStudentId = rosterRows[0]?.student_id_code || 'USH24-001';
    const resolvedProgram = rosterRows[0]?.program || 'General English (USH)';
    const dateLabel = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

    const [result]: any = await pool.query(
      `INSERT INTO teacher_feedbacks
       (student_name, student_email, student_avatar, class_code, category, feedback_text, author_name, author_role, author_avatar, date_label, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'English Tutor', '/image/avatar-tutor-1.png', ?, 'Terkirim', ?)`,
      [studentName, resolvedEmail, resolvedAvatar, classCode, category, text, author, dateLabel, institutionId]
    );

    await pool.query(
      `INSERT INTO feedbacks
       (learner_name, learner_id, avatar, activity_title, activity_type, program_class, submitted_at, status, score, max_score, feedback_text, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Feedback Given', NULL, 100, ?, ?)`,
      [
        studentName,
        resolvedStudentId,
        resolvedAvatar,
        `${category} (${classCode})`,
        category,
        `${resolvedProgram} - ${classCode}`,
        dateLabel,
        text,
        institutionId,
      ]
    );

    const [inserted]: any = await pool.query('SELECT * FROM teacher_feedbacks WHERE id = ? LIMIT 1', [result.insertId]);

    await auditService.record({
      userId: req.user?.id,
      userName: author,
      userRole: req.user?.role || 'tutor',
      action: 'CREATE',
      resource: 'TEACHER_FEEDBACKS',
      details: `Sent MasterFeedback (${category}) to ${studentName}`,
      institutionId,
    });

    res.status(201).json(ApiResponse.created(mapFeedbackRow(inserted[0]), 'MasterFeedback sent successfully'));
  }),

  getSkillProgress: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    let emails: string[] | undefined;
    if (tutorEmail) {
      const [rows]: any = await pool.query(
        `SELECT email FROM teacher_students
         WHERE institution_id = ?
           AND class_code IN (
             SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?
           )`,
        [institutionId, institutionId, tutorEmail]
      );
      emails = rows.map((r: any) => String(r.email));
    }
    const report = await buildGradeReport(institutionId, emails);
    res.json(ApiResponse.ok(report, 'Assigned student skill progress retrieved'));
  }),

  getStudents: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const conditions: string[] = ['institution_id = ?'];
    const params: any[] = [institutionId];

    if (tutorEmail) {
      conditions.push('class_code IN (SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?)');
      params.push(institutionId, tutorEmail);
    }
    if (req.query.classCode && req.query.classCode !== 'All') {
      conditions.push('class_code = ?');
      params.push(String(req.query.classCode));
    }
    if (req.query.search) {
      conditions.push('(name LIKE ? OR student_id_code LIKE ?)');
      const term = `%${String(req.query.search)}%`;
      params.push(term, term);
    }

    const whereSql = conditions.join(' AND ');

    if (!hasPagination) {
      const [rows]: any = await pool.query(
        `SELECT * FROM teacher_students WHERE ${whereSql} ORDER BY id ASC LIMIT 200`,
        params
      );
      return res.json(ApiResponse.ok(rows.map(mapStudentRow), 'Teacher student roster retrieved successfully'));
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const [countRows]: any = await pool.query(
      `SELECT COUNT(*) as total FROM teacher_students WHERE ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows]: any = await pool.query(
      `SELECT * FROM teacher_students WHERE ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(
      ApiResponse.ok(rows.map(mapStudentRow), 'Teacher student roster retrieved successfully', {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      })
    );
  }),

  getMaterials: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const [rows]: any = await pool.query(
      tutorEmail
        ? `SELECT * FROM teacher_materials
           WHERE institution_id = ?
           AND class_code IN (SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?)
           ORDER BY id DESC LIMIT 200`
        : 'SELECT * FROM teacher_materials WHERE institution_id = ? ORDER BY id DESC LIMIT 200',
      tutorEmail ? [institutionId, institutionId, tutorEmail] : [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapMaterialRow), 'Teaching materials retrieved successfully'));
  }),

  createMaterial: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, classCode, program, type, size, iconType, fileId } = req.body;
    const author = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    await assertTutorOwnsClass(req, institutionId, classCode);

    let resolvedProgram = program;
    if (!resolvedProgram) {
      const [classRows]: any = await pool.query(
        'SELECT program FROM teacher_classes WHERE class_code = ? AND institution_id = ? LIMIT 1',
        [classCode, institutionId]
      );
      resolvedProgram = classRows[0]?.program || 'General English (USH)';
    }

    const updatedLabel = new Date().toLocaleDateString('id-ID', { dateStyle: 'medium' });

    const [result]: any = await pool.query(
      `INSERT INTO teacher_materials
       (title, program, class_code, material_type, file_size, updated_label, icon_type, downloads, uploaded_by, file_id, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [title, resolvedProgram, classCode, type || 'Bahan Ajar Tambahan (PDF)', size || '3.2 MB', updatedLabel, iconType || 'pdf', author, fileId || null, institutionId]
    );

    const [inserted]: any = await pool.query('SELECT * FROM teacher_materials WHERE id = ? LIMIT 1', [result.insertId]);

    await auditService.record({
      userId: req.user?.id,
      userName: author,
      userRole: req.user?.role || 'tutor',
      action: 'CREATE',
      resource: 'TEACHER_MATERIALS',
      details: `Uploaded material '${title}' for ${classCode}`,
      institutionId,
    });

    res.status(201).json(ApiResponse.created(mapMaterialRow(inserted[0]), 'Material uploaded successfully'));
  }),

  trackMaterialDownload: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const [existing]: any = await pool.query(
      'SELECT id, class_code, downloads FROM teacher_materials WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Material not found');
    }

    await assertTutorOwnsClass(req, institutionId, existing[0].class_code);

    await pool.query(
      'UPDATE teacher_materials SET downloads = downloads + 1 WHERE id = ? AND institution_id = ?',
      [id, institutionId]
    );
    const [updated]: any = await pool.query('SELECT id, downloads FROM teacher_materials WHERE id = ? LIMIT 1', [id]);

    res.json(
      ApiResponse.ok(
        { id: String(updated[0].id), downloads: updated[0].downloads },
        'Download tracked successfully'
      )
    );
  }),

  // --- Fase 1 PRD: Teacher Proposals to Superadmin ---
  getProposals: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const email = String(req.user?.email || '').toLowerCase();
    const isAdminOrSuper = req.user?.role === 'superadmin' || req.user?.role === 'admin';
    const [rows]: any = isAdminOrSuper
      ? await pool.query(
          'SELECT * FROM teacher_proposals WHERE institution_id = ? ORDER BY created_at DESC LIMIT 100',
          [institutionId]
        )
      : await pool.query(
          'SELECT * FROM teacher_proposals WHERE institution_id = ? AND LOWER(submitted_by_email) = ? ORDER BY created_at DESC LIMIT 100',
          [institutionId, email]
        );

    res.json(
      ApiResponse.ok(
        rows.map((p: any) => ({
          id: String(p.id),
          title: p.title,
          proposalType: p.proposal_type,
          programCode: p.program_code,
          description: p.description || '',
          submittedByEmail: p.submitted_by_email,
          submittedByName: p.submitted_by_name,
          status: p.status,
          reviewNote: p.review_note || '',
          reviewedBy: p.reviewed_by || '',
          createdAt: p.created_at,
        })),
        'Teacher proposals retrieved'
      )
    );
  }),

  createProposal: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, proposalType, programCode, description } = req.body;
    const submittedByEmail = String(req.user?.email || 'maya@tutor.ush.ac.id').toLowerCase();
    const submittedByName = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const [result]: any = await pool.query(
      `INSERT INTO teacher_proposals (title, proposal_type, program_code, description, submitted_by_email, submitted_by_name, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [title, proposalType || 'Material', programCode || 'SHINE', description, submittedByEmail, submittedByName, institutionId]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: submittedByName,
      userRole: req.user?.role || 'tutor',
      action: 'CREATE',
      resource: 'TEACHER_PROPOSALS',
      details: `Submitted ${proposalType || 'Material'} proposal '${title}' (${programCode || 'SHINE'}) for Superadmin approval`,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          proposalType: proposalType || 'Material',
          programCode: programCode || 'SHINE',
          description,
          submittedByEmail,
          submittedByName,
          status: 'Pending',
          reviewNote: '',
          reviewedBy: '',
        },
        'Proposal submitted to Superadmin for approval'
      )
    );
  }),

  // --- Fase 4 PRD: Human-in-the-Loop AI Feedback Draft ---
  generateAiFeedbackDraft: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const { id } = req.params;
    const [rows]: any = await pool.query(
      tutorEmail
        ? `SELECT * FROM student_submissions
           WHERE id = ? AND institution_id = ?
           AND class_code IN (SELECT class_code FROM teacher_classes WHERE institution_id = ? AND tutor_email = ?)
           LIMIT 1`
        : 'SELECT * FROM student_submissions WHERE id = ? AND institution_id = ? LIMIT 1',
      tutorEmail ? [id, institutionId, institutionId, tutorEmail] : [id, institutionId]
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      throw ApiError.notFound('Submission not found or not assigned to your class');
    }
    const sub = rows[0];
    const answerSample = String(sub.direct_answer || sub.notes || sub.file_attachment || '').trim();
    const wordCount = answerSample ? answerSample.split(/\s+/).filter(Boolean).length : 0;

    let draft = `[AI DRAFT — Perlu Review & ACC Teacher]\n• Ringkasan Hasil: Jawaban untuk "${sub.task_title}" (${sub.task_type}) telah dianalisis (${wordCount} kata terdeteksi).\n• Koreksi & Penjelasan: Perhatikan konsistensi tenses (Past/Present) dan variasi kosakata akademik.\n• Rekomendasi Peningkatan Skill: Fokus latihan pada Grammar & Writing cohesion pada Unit berikutnya.`;

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && answerSample.length > 10) {
      try {
        const llmRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are an English LMS AI Assistant helping a teacher draft feedback for "${sub.task_title}". Analyze this student answer and return concise bullet points (Summary, Corrections, Skill Recommendations): "${answerSample.slice(0, 1200)}"`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (llmRes.ok) {
          const llmJson: any = await llmRes.json();
          const candidate = llmJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (typeof candidate === 'string' && candidate.trim().length > 15) {
            draft = candidate.trim();
          }
        }
      } catch {
        // Keep deterministic academic draft
      }
    }

    await pool.query(
      "UPDATE student_submissions SET ai_feedback_draft = ?, ai_feedback_status = 'ai_draft' WHERE id = ? AND institution_id = ?",
      [draft, id, institutionId]
    );

    // Optional CEFR rubric score suggestions when an active rubric is enabled by Superadmin
    const [rubricRows]: any = await pool.query(
      'SELECT * FROM assessment_rubrics WHERE institution_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC LIMIT 1',
      [institutionId]
    );
    let rubricId: string | undefined;
    let suggestedRubricScores: Record<string, number> | undefined;
    let suggestedScore: number | undefined;
    if (rubricRows.length > 0) {
      const rub = rubricRows[0];
      let criteria: any[] = [];
      try {
        if (rub.criteria_json) criteria = JSON.parse(rub.criteria_json);
      } catch {}
      if (criteria.length > 0) {
        rubricId = String(rub.id);
        suggestedRubricScores = {};
        const ratio = wordCount >= 40 ? 0.88 : wordCount >= 15 ? 0.8 : 0.72;
        let total = 0;
        for (const c of criteria) {
          const pts = Math.max(1, Math.min(Number(c.maxPoints || 25), Math.round(Number(c.maxPoints || 25) * ratio)));
          suggestedRubricScores[String(c.key)] = pts;
          total += pts;
        }
        suggestedScore = Math.min(100, total);
      }
    }

    res.json(
      ApiResponse.ok(
        {
          id: String(id),
          aiFeedbackDraft: draft,
          aiFeedbackStatus: 'ai_draft',
          rubricId,
          suggestedRubricScores,
          suggestedScore,
        },
        'AI feedback draft generated (pending teacher approval)'
      )
    );
  }),

  // --- Fase 4 PRD: Teacher Student Groups Management ---
  getGroups: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM student_groups WHERE institution_id = ? ORDER BY created_at DESC LIMIT 100',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((g: any) => {
          let members: { name: string; email: string }[] = [];
          try {
            if (g.members_json) members = JSON.parse(g.members_json);
          } catch {}
          return {
            id: String(g.id),
            classCode: g.class_code,
            groupName: g.group_name,
            members,
            createdByEmail: g.created_by_email,
            createdAt: g.created_at,
          };
        }),
        'Student groups retrieved'
      )
    );
  }),

  createGroup: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { classCode, groupName, members } = req.body;
    const creatorEmail = String(req.user?.email || 'maya@tutor.ush.ac.id').toLowerCase();
    const [result]: any = await pool.query(
      `INSERT INTO student_groups (class_code, group_name, members_json, created_by_email, institution_id)
       VALUES (?, ?, ?, ?, ?)`,
      [classCode, groupName, JSON.stringify(members), creatorEmail, institutionId]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          classCode,
          groupName,
          members,
          createdByEmail: creatorEmail,
        },
        'Student group created'
      )
    );
  }),

  deleteGroup: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    await pool.query('DELETE FROM student_groups WHERE id = ? AND institution_id = ?', [
      req.params.id,
      institutionId,
    ]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Student group deleted'));
  }),

  getAttendance: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { classCode, sessionDate } = req.query;
    const params: any[] = [institutionId];
    let sql = 'SELECT * FROM attendances WHERE institution_id = ?';
    if (classCode) {
      sql += ' AND class_code = ?';
      params.push(String(classCode));
    }
    if (sessionDate) {
      sql += ' AND session_date = ?';
      params.push(String(sessionDate));
    }
    sql += ' ORDER BY session_date DESC, student_name ASC LIMIT 200';
    const [rows]: any = await pool.query(sql, params);
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          classCode: r.class_code,
          className: r.class_name,
          sessionDate: r.session_date,
          studentEmail: r.student_email,
          studentName: r.student_name,
          status: r.status,
          notes: r.notes || '',
          recordedBy: r.recorded_by || '',
        })),
        'Attendance records retrieved'
      )
    );
  }),

  saveAttendance: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const recordedBy = req.user?.name || 'Teacher';
    const { classCode, className, sessionDate, records } = req.body || {};
    if (!classCode || !sessionDate || !Array.isArray(records) || records.length === 0) {
      throw ApiError.badRequest('classCode, sessionDate, and records[] are required');
    }
    for (const rec of records) {
      if (!rec.studentEmail || !rec.studentName) continue;
      const status = ['Present', 'Absent', 'Late', 'Excused'].includes(rec.status) ? rec.status : 'Present';
      await pool.query(
        `INSERT INTO attendances (class_code, class_name, session_date, student_email, student_name, status, notes, recorded_by, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           class_name = VALUES(class_name),
           student_name = VALUES(student_name),
           status = VALUES(status),
           notes = VALUES(notes),
           recorded_by = VALUES(recorded_by)`,
        [
          classCode,
          className || classCode,
          sessionDate,
          rec.studentEmail,
          rec.studentName,
          status,
          rec.notes || null,
          recordedBy,
          institutionId,
        ]
      );
    }
    res.status(201).json(
      ApiResponse.created({ saved: records.length, classCode, sessionDate }, 'Attendance saved successfully')
    );
  }),

  getDiscussions: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { classCode } = req.query;
    const params: any[] = [institutionId];
    let sql = 'SELECT * FROM course_discussions WHERE institution_id = ?';
    if (classCode) {
      sql += ' AND (class_code = ? OR class_code IS NULL)';
      params.push(String(classCode));
    }
    sql += ' ORDER BY id DESC LIMIT 200';
    const [rows]: any = await pool.query(sql, params);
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
    const institutionId = resolveInstitutionId(req);
    const authorName = req.user?.name || 'Dr. Maya Lin, M.Hum.';
    const authorEmail = req.user?.email || 'maya@tutor.ush.ac.id';
    const { program, classCode, unitTitle, title, content, parentId } = req.body || {};
    if (!content || !String(content).trim()) {
      throw ApiError.badRequest('Discussion content is required');
    }
    const [result]: any = await pool.query(
      `INSERT INTO course_discussions
         (program, class_code, unit_title, author_name, author_role, author_email, title, content, parent_id, institution_id)
       VALUES (?, ?, ?, ?, 'tutor', ?, ?, ?, ?, ?)`,
      [
        program || 'General English',
        classCode || null,
        unitTitle || null,
        authorName,
        authorEmail,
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
          authorName,
          authorRole: 'tutor',
          authorEmail,
          title: title ? String(title).trim() : '',
          content: String(content).trim(),
          parentId: parentId ? String(parentId) : null,
          createdAt: new Date().toISOString(),
        },
        'Discussion post created'
      )
    );
  }),

  // --- TEACHER CLASS-SCOPED ANNOUNCEMENTS & CAMPUS NOTICES ---
  getAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = req.user?.email || 'maya@tutor.ush.ac.id';
    const tutorName = req.user?.name || 'Dr. Maya Lin, M.Hum.';
    let userId = req.user?.id;
    if (!userId && tutorEmail) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [tutorEmail]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }

    const result = await announcementService.listForTeacherPortal({
      userId,
      tutorEmail,
      tutorName,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        {
          campusNotices: result.campusNotices,
          myBroadcasts: result.myBroadcasts,
        },
        'Teacher announcements retrieved',
        {
          assignedClasses: result.assignedClasses,
          unreadCount: result.unreadCount,
        }
      )
    );
  }),

  getAnnouncementUnreadCount: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = req.user?.email || '';
    let userId = req.user?.id;
    if (!userId && tutorEmail) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [tutorEmail]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    const unreadCount = await announcementService.getUnreadCountForTeacher({
      userId,
      institutionId,
    });
    res.json(ApiResponse.ok({ unreadCount }, 'Teacher unread announcement count retrieved'));
  }),

  createAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = req.user?.email || '';
    const tutorName = req.user?.name || 'Educator';
    let userId = req.user?.id;
    if (!userId && tutorEmail) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [tutorEmail]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    if (!userId) {
      throw ApiError.unauthorized('Authentication required to broadcast class announcements.');
    }

    const created = await announcementService.createForTeacher({
      data: req.body,
      userId,
      tutorName,
      tutorEmail,
      institutionId,
    });
    res.status(201).json(ApiResponse.created(created, 'Class announcement published successfully'));
  }),

  updateAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = req.user?.email || '';
    const tutorName = req.user?.name || 'Educator';
    let userId = req.user?.id;
    if (!userId && tutorEmail) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [tutorEmail]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    if (!userId) {
      throw ApiError.unauthorized('Authentication required to update class announcements.');
    }

    const updated = await announcementService.updateForTeacher({
      id: String(req.params.id),
      data: req.body,
      userId,
      tutorName,
      tutorEmail,
      institutionId,
    });
    res.json(ApiResponse.ok(updated, 'Class announcement updated successfully'));
  }),

  deleteAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = req.user?.email || '';
    const tutorName = req.user?.name || 'Educator';
    let userId = req.user?.id;
    if (!userId && tutorEmail) {
      const [uRows]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [tutorEmail]
      );
      if (uRows[0]) userId = Number(uRows[0].id);
    }
    if (!userId) {
      throw ApiError.unauthorized('Authentication required to delete class announcements.');
    }

    const removed = await announcementService.removeForTeacher({
      id: String(req.params.id),
      userId,
      tutorName,
      institutionId,
    });
    res.json(ApiResponse.ok(removed, 'Class announcement deleted'));
  }),

  markAnnouncementRead: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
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
    const result = await announcementService.markRead(annId, userId, institutionId, true);
    res.json(ApiResponse.ok(result, 'Announcement marked as read'));
  }),

  getBookings: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const tutorEmail = getTutorEmailScope(req);
    const tutorName = String(req.user?.name || '').trim();
    const [rows]: any = await pool.query(
      tutorEmail
        ? `SELECT id, student_email, student_name, tutor_name, tutor_email, preferred_date, preferred_time, topic, notes, status, created_at
           FROM tutor_booking_requests
           WHERE institution_id = ?
             AND (LOWER(COALESCE(tutor_email, '')) = LOWER(?) OR LOWER(TRIM(tutor_name)) = LOWER(TRIM(?)) OR tutor_email IS NULL)
           ORDER BY FIELD(status, 'Requested', 'Confirmed', 'Completed', 'Cancelled'), id DESC
           LIMIT 50`
        : `SELECT id, student_email, student_name, tutor_name, tutor_email, preferred_date, preferred_time, topic, notes, status, created_at
           FROM tutor_booking_requests
           WHERE institution_id = ?
           ORDER BY FIELD(status, 'Requested', 'Confirmed', 'Completed', 'Cancelled'), id DESC
           LIMIT 50`,
      tutorEmail ? [institutionId, tutorEmail, tutorName] : [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          studentEmail: r.student_email,
          studentName: r.student_name,
          tutorName: r.tutor_name,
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

  updateBookingStatus: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const id = Number(req.params.id);
    const status = String(req.body?.status || '').trim();
    if (!Number.isFinite(id) || id <= 0) {
      throw ApiError.badRequest('Invalid booking ID.');
    }
    if (!['Requested', 'Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      throw ApiError.badRequest('Invalid booking status.');
    }
    const [result]: any = await pool.query(
      'UPDATE tutor_booking_requests SET status = ? WHERE id = ? AND institution_id = ?',
      [status, id, institutionId]
    );
    if (!result.affectedRows) {
      throw ApiError.notFound('Booking request not found.');
    }
    res.json(ApiResponse.ok({ id: String(id), status }, `Booking status updated to ${status}`));
  }),
};
