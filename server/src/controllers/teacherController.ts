import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';

function resolveInstitutionId(req: Request): number {
  return req.user?.institutionId || 1;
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
  };
}

function mapScheduleRow(s: any) {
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
  };
}

function mapSubmissionRow(sub: any) {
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

    const [classRows]: any = await pool.query(
      'SELECT COUNT(*) as totalClasses, COALESCE(SUM(enrolled_count), 0) as totalEnrolled FROM teacher_classes WHERE institution_id = ?',
      [institutionId]
    );
    const [studentCountRows]: any = await pool.query(
      'SELECT COUNT(*) as rosterCount, COALESCE(ROUND(AVG(attendance_rate)), 96) as avgAttendance FROM teacher_students WHERE institution_id = ?',
      [institutionId]
    );
    const [pendingRows]: any = await pool.query(
      "SELECT COUNT(*) as pendingCount FROM student_submissions WHERE institution_id = ? AND status = 'Pending'",
      [institutionId]
    );
    const [scheduleRows]: any = await pool.query(
      'SELECT * FROM teaching_schedules WHERE institution_id = ? ORDER BY id ASC LIMIT 3',
      [institutionId]
    );
    const [submissionRows]: any = await pool.query(
      'SELECT * FROM student_submissions WHERE institution_id = ? ORDER BY id DESC LIMIT 10',
      [institutionId]
    );

    const totalClasses = Number(classRows[0]?.totalClasses || 0);
    const totalStudents = Math.max(Number(classRows[0]?.totalEnrolled || 0), Number(studentCountRows[0]?.rosterCount || 0));
    const avgAttendance = Number(studentCountRows[0]?.avgAttendance || 96);
    const pendingCount = Number(pendingRows[0]?.pendingCount || 0);

    const kpis = [
      { id: '1', label: 'Kelas Aktif', value: `${totalClasses} Kelas`, change: '+1 semester ini', isPositive: true, iconName: 'calendar' },
      { id: '2', label: 'Total Mahasiswa Bimbingan', value: `${totalStudents} Siswa`, change: `${avgAttendance}% tingkat keaktifan`, isPositive: true, iconName: 'users' },
      { id: '3', label: 'Tugas Perlu Dinilai', value: `${pendingCount} Tugas`, change: pendingCount > 0 ? `${Math.min(pendingCount, 4)} mendesak hari ini` : 'Semua sudah dinilai', isPositive: pendingCount === 0, iconName: 'checkSquare' },
      { id: '4', label: 'Jam Mengajar Bulan Ini', value: '38 Jam', change: 'Target: 40 Jam/bln', isPositive: true, iconName: 'clock' },
    ];

    res.json(
      ApiResponse.ok(
        {
          kpis,
          schedules: scheduleRows.map(mapScheduleRow),
          submissions: submissionRows.map(mapSubmissionRow),
        },
        'Teacher dashboard retrieved successfully'
      )
    );
  }),

  getClasses: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM teacher_classes WHERE institution_id = ? ORDER BY id ASC',
      [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapClassRow), 'Teacher classes retrieved successfully'));
  }),

  updateClassProgress: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const { syllabusProgress } = req.body;
    const author = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const [existing]: any = await pool.query(
      'SELECT * FROM teacher_classes WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Class not found');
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
    });

    res.json(ApiResponse.ok(mapClassRow(updated[0]), 'Class syllabus progress updated successfully'));
  }),

  getSchedules: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM teaching_schedules WHERE institution_id = ? ORDER BY id ASC',
      [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapScheduleRow), 'Teaching schedules retrieved successfully'));
  }),

  getSubmissions: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const conditions: string[] = ['institution_id = ?'];
    const params: any[] = [institutionId];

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
        `SELECT * FROM student_submissions WHERE ${whereSql} ORDER BY id DESC`,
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

  gradeSubmission: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const { score, notes, status } = req.body;
    const grader = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const [existing]: any = await pool.query(
      'SELECT * FROM student_submissions WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Submission not found');
    }

    const sub = existing[0];
    const nextStatus = status || 'Graded';

    await pool.query(
      `UPDATE student_submissions
       SET current_score = ?, notes = ?, status = ?, graded_by = ?, graded_at = NOW()
       WHERE id = ? AND institution_id = ?`,
      [Math.round(score), notes || '', nextStatus, grader, id, institutionId]
    );

    const [avgRows]: any = await pool.query(
      `SELECT ROUND(AVG(current_score)) as avgScore, COUNT(*) as gradedCount
       FROM student_submissions
       WHERE institution_id = ? AND (student_email = ? OR student_name = ?) AND status = 'Graded' AND current_score IS NOT NULL`,
      [institutionId, sub.student_email, sub.student_name]
    );
    if (avgRows[0]?.avgScore !== null) {
      await pool.query(
        `UPDATE teacher_students
         SET average_score = ?, completed_tasks = GREATEST(completed_tasks, ?)
         WHERE institution_id = ? AND (email = ? OR name = ?)`,
        [Number(avgRows[0].avgScore), Number(avgRows[0].gradedCount || 1), institutionId, sub.student_email, sub.student_name]
      );
    }

    const [updated]: any = await pool.query(
      'SELECT * FROM student_submissions WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: grader,
      userRole: req.user?.role || 'tutor',
      action: 'UPDATE',
      resource: 'STUDENT_SUBMISSIONS',
      details: `Graded '${sub.task_title}' for ${sub.student_name} (${score}/${sub.max_score})`,
    });

    res.json(ApiResponse.ok(mapSubmissionRow(updated[0]), 'Submission graded successfully'));
  }),

  getFeedbacks: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const [rows]: any = await pool.query(
      'SELECT * FROM teacher_feedbacks WHERE institution_id = ? ORDER BY id DESC',
      [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapFeedbackRow), 'Teacher feedbacks retrieved successfully'));
  }),

  createFeedback: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { studentName, studentEmail, studentAvatar, classCode, category, text } = req.body;
    const author = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const resolvedEmail =
      studentEmail ||
      (studentName.toLowerCase().includes('rina')
        ? 'rina@student.ush.ac.id'
        : studentName.toLowerCase().includes('alya')
        ? 'alya@student.ush.ac.id'
        : studentName.toLowerCase().includes('budi')
        ? 'budi@student.ush.ac.id'
        : 'siti@student.ush.ac.id');

    const resolvedAvatar =
      studentAvatar ||
      (studentName.toLowerCase().includes('alya')
        ? '/image/avatar-alya.png'
        : studentName.toLowerCase().includes('budi')
        ? '/image/avatar-student-1.png'
        : studentName.toLowerCase().includes('siti')
        ? '/image/avatar-student-2.png'
        : '/image/avatar-rina.png');

    const [result]: any = await pool.query(
      `INSERT INTO teacher_feedbacks
       (student_name, student_email, student_avatar, class_code, category, feedback_text, author_name, author_role, author_avatar, date_label, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'English Tutor', '/image/avatar-tutor-1.png', 'Baru saja', 'Terkirim', ?)`,
      [studentName, resolvedEmail, resolvedAvatar, classCode, category, text, author, institutionId]
    );

    const [inserted]: any = await pool.query('SELECT * FROM teacher_feedbacks WHERE id = ? LIMIT 1', [result.insertId]);

    await auditService.record({
      userId: req.user?.id,
      userName: author,
      userRole: req.user?.role || 'tutor',
      action: 'CREATE',
      resource: 'TEACHER_FEEDBACKS',
      details: `Sent MasterFeedback (${category}) to ${studentName}`,
    });

    res.status(201).json(ApiResponse.created(mapFeedbackRow(inserted[0]), 'MasterFeedback sent successfully'));
  }),

  getStudents: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const conditions: string[] = ['institution_id = ?'];
    const params: any[] = [institutionId];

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
        `SELECT * FROM teacher_students WHERE ${whereSql} ORDER BY id ASC`,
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
    const [rows]: any = await pool.query(
      'SELECT * FROM teacher_materials WHERE institution_id = ? ORDER BY id DESC',
      [institutionId]
    );
    res.json(ApiResponse.ok(rows.map(mapMaterialRow), 'Teaching materials retrieved successfully'));
  }),

  createMaterial: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { title, classCode, program, type, size, iconType, fileId } = req.body;
    const author = req.user?.name || 'Dr. Maya Lin, M.Hum.';

    const resolvedProgram =
      program ||
      (classCode === 'TOEFL-01'
        ? 'TOEFL ITP Preparation'
        : classCode === 'GE-03'
        ? 'General English (USH)'
        : 'Academic English Readiness');

    const [result]: any = await pool.query(
      `INSERT INTO teacher_materials
       (title, program, class_code, material_type, file_size, updated_label, icon_type, downloads, uploaded_by, file_id, institution_id)
       VALUES (?, ?, ?, ?, ?, 'Hari ini', ?, 0, ?, ?, ?)`,
      [title, resolvedProgram, classCode, type || 'Bahan Ajar Tambahan (PDF)', size || '3.2 MB', iconType || 'pdf', author, fileId || null, institutionId]
    );

    const [inserted]: any = await pool.query('SELECT * FROM teacher_materials WHERE id = ? LIMIT 1', [result.insertId]);

    await auditService.record({
      userId: req.user?.id,
      userName: author,
      userRole: req.user?.role || 'tutor',
      action: 'CREATE',
      resource: 'TEACHER_MATERIALS',
      details: `Uploaded material '${title}' for ${classCode}`,
    });

    res.status(201).json(ApiResponse.created(mapMaterialRow(inserted[0]), 'Material uploaded successfully'));
  }),

  trackMaterialDownload: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const { id } = req.params;
    const [existing]: any = await pool.query(
      'SELECT id, downloads FROM teacher_materials WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Material not found');
    }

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
};
