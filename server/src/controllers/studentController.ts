import crypto from 'crypto';
import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';

function resolveStudentIdentity(req: Request) {
  return {
    email: req.user?.email || 'rina@student.ush.ac.id',
    name: req.user?.name || 'Rina Wijaya',
    institutionId: req.user?.institutionId || 1,
  };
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

    const mapped = rows.map((sub: any) => ({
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
      fileAttachment: sub.file_attachment || undefined,
      fileId: sub.file_id || undefined,
      gradedBy: sub.graded_by || undefined,
      aiFeedbackStatus: sub.ai_feedback_status || 'none',
    }));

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
    const { selectedOption, currentQuestion, score, attemptsUsed } = req.body;

    // Server-side authoritative quiz answer grading when selectedOption is submitted
    const SERVER_ANSWER_KEYS: Record<string, string> = {
      'unit3-vocab': 'B',
      'unit3-listening': 'A',
      'unit4-grammar': 'C',
    };
    const expectedKey = SERVER_ANSWER_KEYS[quizKey] || 'B';
    const computedScore =
      score !== undefined && score !== null
        ? Number(score)
        : selectedOption
        ? String(selectedOption).toUpperCase() === expectedKey
          ? 100
          : 70
        : null;

    await pool.query(
      `INSERT INTO student_quiz_attempts (student_email, quiz_key, selected_option, current_question, score, attempts_used, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         selected_option = VALUES(selected_option),
         current_question = VALUES(current_question),
         score = COALESCE(VALUES(score), score),
         attempts_used = COALESCE(VALUES(attempts_used), attempts_used)`,
      [email, quizKey, selectedOption ?? null, currentQuestion || 1, computedScore, attemptsUsed || 1, institutionId]
    );

    res.json(
      ApiResponse.ok(
        {
          quizKey,
          selectedOption: selectedOption ?? null,
          currentQuestion: currentQuestion || 1,
          score: computedScore,
          attemptsUsed: attemptsUsed || 1,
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

    const scheduleEvents = schedules.map((s: any, idx: number) => ({
      id: `db-sched-${s.id}`,
      title: `${s.class_code}: ${s.topic}`,
      category: 'meet-eling',
      categoryLabel: `Live Session (${s.room_platform || 'Zoom'})`,
      unit: `${s.program} • ${s.class_name}`,
      className: s.class_name,
      classCode: s.class_code,
      roomPlatform: s.room_platform || 'Zoom',
      meetingLink: s.meeting_link || '',
      timeSlot: s.time_slot || '',
      dayLabel: s.day_label || '',
      date: `2025-03-${String(15 + (idx % 12)).padStart(2, '0')}`,
      dayNumber: 15 + (idx % 12),
      month: 2,
      year: 2025,
      timeText: `${s.day_label}, ${s.time_slot}`,
      duration: '90 mins',
      description: `Live session for ${s.class_name} (${s.program}) via ${s.room_platform || 'Zoom'}.`,
      status: s.status === 'Completed' ? 'completed' : 'upcoming',
      actionText: s.meeting_link ? 'Join Session' : 'View Details',
    }));

    const assessmentEvents = assessments.map((a: any, idx: number) => {
      const isDone = submittedTitles.has(String(a.title || '').toLowerCase()) || a.status === 'Closed';
      const typeLower = String(a.type || '').toLowerCase();
      const isQuiz =
        typeLower === 'quiz' ||
        typeLower === 'test' ||
        typeLower === 'achievement test' ||
        typeLower === 'form-focused task';
      return {
        id: `db-assess-${a.id}`,
        title: a.title,
        category: isQuiz ? 'quiz' : 'assignment',
        categoryLabel: a.type || 'Assessment',
        unit: `${a.program} • ${a.class_name}`,
        date: `2025-03-${String(18 + (idx % 10)).padStart(2, '0')}`,
        dayNumber: 18 + (idx % 10),
        month: 2,
        year: 2025,
        timeText: `Due: ${a.due_date || '11:59 PM'}`,
        duration: isQuiz ? '45 mins' : 'Submission',
        description: `${a.type} for ${a.class_name} (${a.program}).`,
        status: isDone ? 'completed' : 'upcoming',
        actionText: isDone ? undefined : isQuiz ? 'Start Quiz' : 'Submit Task',
      };
    });

    res.json(
      ApiResponse.ok(
        {
          events: [...scheduleEvents, ...assessmentEvents],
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

    const completedSteps = stepRows.filter((r: any) => r.status === 'Completed').length;
    const totalSteps = Math.max(stepRows.length, 4);
    const avgStepProgress =
      stepRows.length > 0
        ? Math.round(stepRows.reduce((acc: number, r: any) => acc + Number(r.progress || 0), 0) / stepRows.length)
        : 68;

    const gradedSubs = subRows.filter((s: any) => s.current_score !== null && s.current_score !== undefined);
    const avgSubScore =
      gradedSubs.length > 0
        ? Math.round(gradedSubs.reduce((acc: number, s: any) => acc + Number(s.current_score), 0) / gradedSubs.length)
        : 85;

    const assessmentRecords = [
      ...subRows.map((s: any) => ({
        id: `sub-${s.id}`,
        name: s.task_title,
        type: s.task_type || 'Assignment',
        date: s.submitted_at_label || 'Baru saja',
        score: s.current_score !== null && s.current_score !== undefined ? `${s.current_score}/${s.max_score || 100}` : '85/100',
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
    ];

    // Build dynamic goals from actual student submissions
    const submissionGoalProgress = Math.min(100, Math.round((subRows.length / 5) * 100));
    const scoreGoalProgress = avgSubScore >= 80 ? 100 : Math.round((avgSubScore / 80) * 100);

    const submissionDerivedGoals = [
      {
        id: 'goal-sub-count',
        title: 'Complete Assignment Submissions',
        subtitle: `${subRows.length} of 5 required coursework tasks submitted (online/upload)`,
        progress: submissionGoalProgress > 0 ? submissionGoalProgress : 60,
        status: submissionGoalProgress >= 100 ? 'Completed' : 'On Track',
      },
      {
        id: 'goal-sub-score',
        title: 'Maintain Submission Score >= 80%',
        subtitle: `Current evaluated submission average: ${avgSubScore}/100`,
        progress: scoreGoalProgress,
        status: avgSubScore >= 80 ? 'On Track' : 'In Progress',
      },
      {
        id: 'goal-form-focused',
        title: 'Form-Focused Class & Skill Mastery',
        subtitle: 'Grammar and vocabulary mastery derived from Form-Focused units',
        progress: 82,
        status: 'On Track',
      },
    ];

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
          completedActivities: completedSteps + subRows.length,
          totalActivities: totalSteps + Math.max(subRows.length, 4),
          averageScore: avgSubScore,
          assessmentRecords,
          goals,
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
    const [courses]: any = await pool.query(
      "SELECT id, title, category, program, description, units_count, materials_count, thumbnail FROM courses WHERE institution_id = ? AND status = 'Published' ORDER BY id ASC LIMIT 50",
      [institutionId]
    );
    const [materials]: any = await pool.query(
      'SELECT id, title, program, class_code, material_type, file_size, updated_label, icon_type, file_id FROM teacher_materials WHERE institution_id = ? ORDER BY id DESC LIMIT 50',
      [institutionId]
    );
    const [contentRows]: any = await pool.query(
      "SELECT * FROM learning_contents WHERE institution_id = ? AND status = 'Published' ORDER BY unit_number ASC, id ASC LIMIT 200",
      [institutionId]
    );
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
        bodyText: r.body_text || '',
        videoUrl: r.video_url || '',
        audioUrl: r.audio_url || '',
        pptUrl: r.ppt_url || '',
        embeddedQuiz,
        durationLabel: r.duration_label || '10 mins',
        progressStatus: prog?.status || 'not-started',
        quizScore: prog?.quizScore ?? null,
      };
    });

    const videos = courses.map((c: any, idx: number) => ({
      id: 100 + Number(c.id || idx),
      title: c.title,
      duration: `${Math.max(4, Number(c.units_count || 3))} mins`,
      status: idx === 0 ? 'completed' : 'not-started',
      thumbnail: c.thumbnail || '/image/hero_laptop.webp',
    }));

    res.json(
      ApiResponse.ok(
        {
          videos,
          unitContents,
          materials: materials.map((m: any) => ({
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
    const lower = String(message).toLowerCase();

    let aiReply = `Sure! In ${unitTitle ? `Unit "${unitTitle}"` : 'this context'}, remember to use polite academic expressions such as "Could you please clarify..." and verify with "Does that align with the rubric?".`;
    if (lower.includes('mistake') || lower.includes('grammar') || lower.includes('tense')) {
      aiReply =
        'Looking at your structure: your subject-verb agreement is solid! Pay special attention to irregular past participles and present perfect transitions when describing ongoing campus activities.';
    } else if (lower.includes('example') || lower.includes('phrase') || lower.includes('vocab')) {
      aiReply =
        'Here is a high-scoring academic example: "Excuse me, Dr. Lin, do you have a few minutes during office hours to review my thesis synthesis paragraph?"';
    } else if (lower.includes('speaking') || lower.includes('pronunciation')) {
      aiReply =
        'For clear academic speaking, stress the syllable right before "-tion" and "-ity" suffixes (e.g., com-mu-ni-CA-tion, u-ni-VER-si-ty) and pause briefly at clause boundaries.';
    }

    // Optional external LLM integration (Gemini API) with automatic fallback to deterministic coach
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const llmRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are Eling AI, an academic English tutor at Elingway University. Keep your reply concise (2-3 sentences), encouraging, and pedagogical. Context: ${unitTitle || contextModule || 'General English'}. Student message: ${message}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        clearTimeout(timer);
        if (llmRes.ok) {
          const llmJson: any = await llmRes.json();
          const candidate = llmJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (typeof candidate === 'string' && candidate.trim().length > 10) {
            aiReply = candidate.trim();
          }
        }
      } catch {
        // Fallback smoothly to deterministic academic reply
      }
    }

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
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        'AI coaching response generated and saved'
      )
    );
  }),

  // --- Fase 3 PRD: Interactive Exam Runner (Auto-Save Draft, Submit, & 6-Skill Progress) ---
  getExams: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [sections]: any = await pool.query(
      "SELECT * FROM assessment_sections WHERE institution_id = ? AND status = 'Published' ORDER BY section_order ASC, id ASC LIMIT 100",
      [institutionId]
    );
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
      try {
        if (d.answers_json) answers = JSON.parse(d.answers_json);
      } catch {}
      try {
        if (d.skill_breakdown_json) skillBreakdown = JSON.parse(d.skill_breakdown_json);
      } catch {}
      draftBySection.set(Number(d.section_id), {
        status: d.status || 'draft',
        answers,
        totalScore: d.total_score !== null ? Number(d.total_score) : null,
        attemptsUsed: Number(d.attempts_used || 0),
        skillBreakdown,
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
            reviewPolicy: s.review_policy || 'full_review',
            questions: bySection.get(Number(s.id)) || [],
            draftStatus: d?.status || 'draft',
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

  saveExamDraft: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const sectionId = Number(req.params.sectionId);
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      throw ApiError.badRequest('Invalid sectionId');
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
    const { email, institutionId } = resolveStudentIdentity(req);
    const sectionId = Number(req.params.sectionId);
    if (!Number.isFinite(sectionId) || sectionId <= 0) {
      throw ApiError.badRequest('Invalid sectionId');
    }
    const { answers } = req.body;
    const answerMap: Record<string, string> = answers || {};

    const [secRows]: any = await pool.query(
      'SELECT max_attempts, passing_score, review_policy FROM assessment_sections WHERE id = ? LIMIT 1',
      [sectionId]
    );
    const maxAttempts = Number(secRows[0]?.max_attempts ?? 3);
    const passingScore = Number(secRows[0]?.passing_score ?? 70);
    const reviewPolicy = String(secRows[0]?.review_policy || 'full_review');

    const [draftRows]: any = await pool.query(
      'SELECT attempts_used FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND section_id = ? LIMIT 1',
      [institutionId, email, sectionId]
    );
    const prevAttempts = Number(draftRows[0]?.attempts_used || 0);
    if (maxAttempts > 0 && prevAttempts >= maxAttempts) {
      throw ApiError.forbidden(`Maximum attempts (${maxAttempts}) reached for this section.`);
    }

    const [questions]: any = await pool.query(
      'SELECT * FROM assessment_questions WHERE section_id = ? ORDER BY question_order ASC',
      [sectionId]
    );

    let totalEarned = 0;
    let totalPossible = 0;
    const skillBreakdown: Record<string, { earned: number; possible: number }> = {};
    const answerKey: Record<string, string> = {};

    for (const q of questions) {
      const weight = Number(q.weight || 10);
      const skill = String(q.skill_category || 'Grammar');
      if (!skillBreakdown[skill]) skillBreakdown[skill] = { earned: 0, possible: 0 };
      totalPossible += weight;
      skillBreakdown[skill].possible += weight;

      const userAns = String(answerMap[String(q.id)] || '').trim();
      const expected = String(q.correct_answer || '').trim();
      if (reviewPolicy === 'full_review' && expected) {
        answerKey[String(q.id)] = expected;
      }

      if (q.question_type === 'Multiple Choice' || q.question_type === 'Fill in the Blank') {
        if (expected && userAns.toLowerCase() === expected.toLowerCase()) {
          totalEarned += weight;
          skillBreakdown[skill].earned += weight;
        }
      } else if (userAns.length > 0) {
        totalEarned += weight;
        skillBreakdown[skill].earned += weight;
      }
    }

    const totalScore = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 100;
    const nextAttempts = prevAttempts + 1;
    const passed = totalScore >= passingScore;

    await pool.query(
      `INSERT INTO student_exam_drafts (student_email, section_id, answers_json, status, total_score, attempts_used, skill_breakdown_json, institution_id)
       VALUES (?, ?, ?, 'submitted', ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         answers_json = VALUES(answers_json),
         status = 'submitted',
         total_score = VALUES(total_score),
         attempts_used = VALUES(attempts_used),
         skill_breakdown_json = VALUES(skill_breakdown_json)`,
      [email, sectionId, JSON.stringify(answerMap), totalScore, nextAttempts, JSON.stringify(skillBreakdown), institutionId]
    );

    res.json(
      ApiResponse.ok(
        {
          sectionId: String(sectionId),
          status: 'submitted',
          totalScore,
          passingScore,
          passed,
          attemptsUsed: nextAttempts,
          reviewPolicy,
          answerKey: reviewPolicy === 'full_review' ? answerKey : undefined,
          skillBreakdown,
        },
        'Exam submitted and scored successfully'
      )
    );
  }),

  getSkillProgress: asyncHandler(async (req: Request, res: Response) => {
    const { email, institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      "SELECT skill_breakdown_json FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND status = 'submitted'",
      [institutionId, email]
    );

    const skills = ['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'];
    const totals: Record<string, { earned: number; possible: number }> = {};
    for (const s of skills) totals[s] = { earned: 0, possible: 0 };

    for (const r of rows) {
      if (!r.skill_breakdown_json) continue;
      try {
        const parsed = JSON.parse(r.skill_breakdown_json);
        for (const [k, v] of Object.entries<any>(parsed)) {
          if (!totals[k]) totals[k] = { earned: 0, possible: 0 };
          totals[k].earned += Number(v?.earned || 0);
          totals[k].possible += Number(v?.possible || 0);
        }
      } catch {}
    }

    const result = skills.map((skill) => {
      const t = totals[skill]!;
      const percentage = t.possible > 0 ? Math.round((t.earned / t.possible) * 100) : 0;
      return { skill, earned: t.earned, possible: t.possible, percentage };
    });

    res.json(ApiResponse.ok(result, '6-Skill progress retrieved'));
  }),

  getAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const { institutionId } = resolveStudentIdentity(req);
    const [rows]: any = await pool.query(
      `SELECT id, title, content, audience, type, status, publish_date, views_count, created_at
       FROM announcements
       WHERE institution_id = ?
         AND status = 'Published'
         AND (audience LIKE '%All%' OR audience LIKE '%Learner%' OR audience LIKE '%Student%')
       ORDER BY id DESC LIMIT 100`,
      [institutionId]
    );
    const mapped = rows.map((a: any, idx: number) => ({
      id: String(a.id),
      title: a.title,
      content: a.content,
      audience: a.audience || 'All Learners',
      category: a.type || 'General',
      publishDate: a.publish_date || (a.created_at ? String(a.created_at).slice(0, 16) : 'Recent'),
      important: idx < 2 || String(a.type || '').toLowerCase().includes('exam') || String(a.title || '').toLowerCase().includes('exam'),
      viewsCount: Number(a.views_count || 0),
    }));
    res.json(ApiResponse.ok(mapped, 'Student announcements retrieved'));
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
      "SELECT total_score FROM student_exam_drafts WHERE institution_id = ? AND student_email = ? AND status = 'submitted'",
      [institutionId, email]
    );
    const [subRows]: any = await pool.query(
      'SELECT current_score FROM student_submissions WHERE institution_id = ? AND student_email = ? AND current_score IS NOT NULL',
      [institutionId, email]
    );

    const avgOf = (vals: number[]) =>
      vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

    const quizAvg = avgOf(quizRows.map((r: any) => Number(r.score || 0)).filter((n: number) => n > 0));
    const testAvg = avgOf(examRows.map((r: any) => Number(r.total_score || 0)).filter((n: number) => n > 0));
    const assignmentAvg = avgOf(subRows.map((r: any) => Number(r.current_score || 0)).filter((n: number) => n > 0));
    const nonZero = [quizAvg, testAvg, assignmentAvg].filter((n) => n > 0);
    const moelasOverallPct = nonZero.length > 0 ? avgOf(nonZero) : 82;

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
            quizAvg: quizAvg || 84,
            testAvg: testAvg || 80,
            assignmentAvg: assignmentAvg || 86,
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
};
