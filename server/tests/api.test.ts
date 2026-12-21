import bcrypt from 'bcryptjs';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/config/db.ts';
import { env } from '../src/config/env.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5001';

async function api(
  method: string,
  pathStr: string,
  body?: unknown,
  headers: Record<string, string> = {}
) {
  const res = await fetch(`${BASE_URL}${pathStr}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, text: undefined as string | undefined };
}

describe('Elingways Enterprise API & Security Suite', () => {
  let teacherToken = '';
  let studentToken = '';
  let superadminToken = '';
  let createdSubmissionId: string | null = null;
  let uploadedFileId: string | null = null;
  let createdTicketId: string | null = null;
  let hadGeneralSettingsRow = false;
  let previousGeneralSettings: unknown = null;
  let hadUsersRow = false;
  let previousUsersPayload: unknown = null;

  const tempUserIds: number[] = [];
  const tempLearnerIds: number[] = [];
  const tempFeedbackIds: number[] = [];
  const tempUploadIds: string[] = [];
  const tempTeacherStudentIds: number[] = [];
  const tempStudentProgramIds: number[] = [];
  let createdToeflClassId: number | null = null;
  let prevToeflClassTutor: { id: number; tutorEmail: string | null } | null = null;

  const clearServerRateLimits = async () => {
    try {
      const [saRows]: any = await pool.query(
        "SELECT id, name, email, role, institution_id, token_version FROM users WHERE role = 'superadmin' AND is_active = 1 LIMIT 1"
      );
      const headers: Record<string, string> = {};
      if (saRows.length > 0) {
        const u = saRows[0];
        const token = jwt.sign(
          {
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            institutionId: u.institution_id,
            tokenVersion: Number(u.token_version || 1),
          },
          env.JWT_SECRET,
          { expiresIn: '5m' }
        );
        headers['Authorization'] = `Bearer ${token}`;
      }
      await api('POST', '/api/superadmin/system/cache/clear', undefined, headers);
    } catch {
      // Non-fatal if cache clear fails
    }
  };

  before(async () => {
    await clearServerRateLimits();

    // Ensure TOEFL-01 belongs to maya@tutor.ush.ac.id for tutor ownership & submission tests
    const [tcRows]: any = await pool.query(
      "SELECT id, tutor_email FROM teacher_classes WHERE institution_id = 1 AND class_code = 'TOEFL-01' LIMIT 1"
    );
    if (tcRows.length === 0) {
      const [ins]: any = await pool.query(
        `INSERT INTO teacher_classes (class_code, class_name, program, tutor_email, schedule_day, schedule_time, mode, enrolled_count, capacity, institution_id)
         VALUES ('TOEFL-01', 'TOEFL ITP Class A', 'TOEFL ITP Preparation', 'maya@tutor.ush.ac.id', 'Senin & Rabu', '09:00 - 10:30', 'Online', 15, 25, 1)`
      );
      createdToeflClassId = Number(ins.insertId);
    } else if (String(tcRows[0].tutor_email || '').toLowerCase() !== 'maya@tutor.ush.ac.id') {
      prevToeflClassTutor = { id: Number(tcRows[0].id), tutorEmail: tcRows[0].tutor_email };
      await pool.query(
        "UPDATE teacher_classes SET tutor_email = 'maya@tutor.ush.ac.id' WHERE id = ?",
        [tcRows[0].id]
      );
    }

    // Ensure rina@student.ush.ac.id is enrolled in GE-01 and TOEFL-01 in teacher_students
    for (const cls of [
      { code: 'GE-01', program: 'SHINE Program' },
      { code: 'TOEFL-01', program: 'TOEFL ITP Preparation' },
    ]) {
      const [tsRows]: any = await pool.query(
        "SELECT id FROM teacher_students WHERE institution_id = 1 AND LOWER(email) = 'rina@student.ush.ac.id' AND class_code = ? LIMIT 1",
        [cls.code]
      );
      if (tsRows.length === 0) {
        const sid = `TEST-FIX-${cls.code}-${Date.now().toString().slice(-4)}`;
        const [ins]: any = await pool.query(
          `INSERT INTO teacher_students (student_id_code, name, email, class_code, program, status, institution_id)
           VALUES (?, 'Rina Wijaya', 'rina@student.ush.ac.id', ?, ?, 'Active', 1)`,
          [sid, cls.code, cls.program]
        );
        tempTeacherStudentIds.push(Number(ins.insertId));
      }
    }

    // Ensure rina@student.ush.ac.id is enrolled in SHINE & GLORY in student_programs
    for (const prog of [
      { code: 'SHINE', name: 'SHINE Program' },
      { code: 'GLORY', name: 'GLORY Program' },
    ]) {
      const [spRows]: any = await pool.query(
        "SELECT id FROM student_programs WHERE institution_id = 1 AND LOWER(student_email) = 'rina@student.ush.ac.id' AND UPPER(program_code) = ? LIMIT 1",
        [prog.code]
      );
      if (spRows.length === 0) {
        const [ins]: any = await pool.query(
          `INSERT INTO student_programs (student_email, student_name, program_code, program_name, assigned_by, institution_id)
           VALUES ('rina@student.ush.ac.id', 'Rina Wijaya', ?, ?, 'Test Fixture', 1)`,
          [prog.code, prog.name]
        );
        tempStudentProgramIds.push(Number(ins.insertId));
      }
    }
  });

  after(async () => {
    if (createdSubmissionId) {
      await pool.query('DELETE FROM student_submissions WHERE id = ?', [createdSubmissionId]);
      await pool.query(
        'UPDATE teacher_students SET average_score = 88, completed_tasks = 10 WHERE student_id_code = ?',
        ['USH24-001']
      );
      await pool.query(
        'UPDATE learners SET avg_score = 88, progress = 78 WHERE learner_id = ?',
        ['USH24-001']
      );
    }
    await pool.query(
      "DELETE FROM feedbacks WHERE activity_title = 'Automated Test Essay Submission' OR feedback_text LIKE 'Authorized feedback%' OR feedback_text LIKE 'Teacher reverse synced feedback%'"
    );
    await pool.query("DELETE FROM teacher_students WHERE student_id_code LIKE 'SHARED-%' OR student_id_code = 'TEST-CSV-1'");
    await pool.query("DELETE FROM classes WHERE name LIKE 'Synced Class %'");
    await pool.query(
      "DELETE FROM classes WHERE name IN ('GE-03', 'TOEFL-01') AND tutor = 'Pending Assignment' AND enrolled = 0"
    );
    await pool.query(
      "DELETE FROM teacher_classes WHERE class_name LIKE 'Synced Class %' OR class_code LIKE 'Synced Class %'"
    );
    await pool.query(
      "DELETE FROM learners WHERE learner_id LIKE 'SYNC-%' OR email LIKE 'sync-learner-%@student.ush.ac.id'"
    );
    if (createdTicketId) {
      await pool.query('DELETE FROM support_tickets WHERE id = ?', [createdTicketId]);
    }
    if (tempLearnerIds.length > 0) {
      await pool.query('DELETE FROM learners WHERE id IN (?)', [tempLearnerIds]);
    }
    if (tempFeedbackIds.length > 0) {
      await pool.query('DELETE FROM teacher_feedbacks WHERE id IN (?)', [tempFeedbackIds]);
    }
    if (tempUserIds.length > 0) {
      await pool.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [tempUserIds]);
      await pool.query('DELETE FROM users WHERE id IN (?)', [tempUserIds]);
    }
    await pool.query('DELETE FROM users WHERE email = ?', ['synced-tutor@elingway.id']);
    await pool.query('DELETE FROM audit_logs WHERE institution_id = 2');

    const allUploadIds = [
      ...(uploadedFileId ? [uploadedFileId] : []),
      ...tempUploadIds,
    ];
    for (const fid of allUploadIds) {
      const [rows]: any = await pool.query(
        'SELECT category, stored_name FROM uploaded_files WHERE id = ? LIMIT 1',
        [fid]
      );
      if (rows[0]) {
        const diskPath = path.resolve(__dirname, '../uploads', rows[0].category, rows[0].stored_name);
        if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
      }
      await pool.query('DELETE FROM uploaded_files WHERE id = ?', [fid]);
    }

    if (hadGeneralSettingsRow) {
      await pool.query(
        'UPDATE superadmin_collections SET payload = ? WHERE collection_key = ?',
        [JSON.stringify(previousGeneralSettings), 'generalSettings']
      );
    } else {
      await pool.query('DELETE FROM superadmin_collections WHERE collection_key = ?', ['generalSettings']);
    }

    if (hadUsersRow) {
      await pool.query(
        'UPDATE superadmin_collections SET payload = ? WHERE collection_key = ?',
        [JSON.stringify(previousUsersPayload), 'users']
      );
    } else {
      await pool.query('DELETE FROM superadmin_collections WHERE collection_key = ?', ['users']);
    }

    if (createdToeflClassId) {
      await pool.query('DELETE FROM teacher_classes WHERE id = ?', [createdToeflClassId]);
    }
    if (prevToeflClassTutor) {
      await pool.query('UPDATE teacher_classes SET tutor_email = ? WHERE id = ?', [
        prevToeflClassTutor.tutorEmail,
        prevToeflClassTutor.id,
      ]);
    }
    if (tempTeacherStudentIds.length > 0) {
      await pool.query('DELETE FROM teacher_students WHERE id IN (?)', [tempTeacherStudentIds]);
    }
    if (tempStudentProgramIds.length > 0) {
      await pool.query('DELETE FROM student_programs WHERE id IN (?)', [tempStudentProgramIds]);
    }
    await clearServerRateLimits();

    await pool.end();
  });

  it('1. Health check & API docs return healthy status and module list', async () => {
    const health = await api('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');
    assert.equal(health.json.database.status, 'connected');

    const docs = await api('GET', '/api/docs');
    assert.equal(docs.status, 200);
    const prefixes = docs.json.data.modules.map((m: any) => m.prefix);
    assert.ok(prefixes.includes('/api/teacher/*'));
    assert.ok(prefixes.includes('/api/student/*'));
    assert.ok(prefixes.includes('/api/superadmin/*'));
    assert.ok(prefixes.includes('/api/files/*'));
  });

  it('2. Unmatched /api route returns structured 404 JSON', async () => {
    const res = await api('GET', '/api/definitely-missing-route');
    assert.equal(res.status, 404);
    assert.equal(res.json.success, false);
  });

  it('3. Auth login issues access + refresh tokens and rejects bad passwords', async () => {
    const bad = await api('POST', '/api/auth/login', {
      email: 'rina@student.ush.ac.id',
      password: 'wrongpassword',
    });
    assert.equal(bad.status, 401);

    const teacherLogin = await api('POST', '/api/auth/login', {
      email: 'maya@tutor.ush.ac.id',
      password: 'tutor123',
    });
    assert.equal(teacherLogin.status, 200);
    assert.ok(teacherLogin.json.data.token);
    assert.ok(teacherLogin.json.data.refreshToken);
    teacherToken = teacherLogin.json.data.token;

    const studentLogin = await api('POST', '/api/auth/login', {
      email: 'rina@student.ush.ac.id',
      password: 'student123',
    });
    assert.equal(studentLogin.status, 200);
    studentToken = studentLogin.json.data.token;

    const superLogin = await api('POST', '/api/auth/login', {
      email: 'superadmin@elingway.id',
      password: 'admin123',
    });
    assert.equal(superLogin.status, 200);
    superadminToken = superLogin.json.data.token;

    const refreshed = await api('POST', '/api/auth/refresh', {
      refreshToken: teacherLogin.json.data.refreshToken,
    });
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.json.data.token);
    assert.ok(refreshed.json.data.refreshToken);

    const me = await api('GET', '/api/auth/me', undefined, {
      Authorization: `Bearer ${refreshed.json.data.token}`,
    });
    assert.equal(me.status, 200);
    assert.equal(me.json.data.email, 'maya@tutor.ush.ac.id');
  });

  it('4. RBAC Enforcement blocks unauthenticated or wrong-role requests when enforced', async () => {
    const unauth = await api('GET', '/api/superadmin/state', undefined, {
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(unauth.status, 401);

    const studentOnSuperadmin = await api('GET', '/api/superadmin/state', undefined, {
      Authorization: `Bearer ${studentToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(studentOnSuperadmin.status, 403);

    const studentOnTeacher = await api('GET', '/api/teacher/classes', undefined, {
      Authorization: `Bearer ${studentToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(studentOnTeacher.status, 403);

    const teacherAllowed = await api('GET', '/api/teacher/classes', undefined, {
      Authorization: `Bearer ${teacherToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(teacherAllowed.status, 200);

    const superAllowed = await api('GET', '/api/superadmin/state', undefined, {
      Authorization: `Bearer ${superadminToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(superAllowed.status, 200);
  });

  it('5. Zod validation rejects malformed payloads cleanly with 400', async () => {
    const badProgress = await api(
      'PATCH',
      '/api/teacher/classes/1/progress',
      {
        syllabusProgress: 150,
      },
      { Authorization: `Bearer ${teacherToken}` }
    );
    assert.equal(badProgress.status, 400);

    const badCollection = await api(
      'PUT',
      '/api/superadmin/collections/not_a_valid_key',
      {
        data: [],
      },
      { Authorization: `Bearer ${superadminToken}` }
    );
    assert.equal(badCollection.status, 400);
  });

  it('6. Cross-role Student submission -> Teacher grading persists in MySQL', async () => {
    const submitRes = await api(
      'POST',
      '/api/student/submissions',
      {
        taskTitle: 'Automated Test Assignment',
        classCode: 'TOEFL-01',
        taskType: 'Individual Assignment',
        fileAttachment: 'AutoTest_Report.pdf',
        notes: 'Automated integration test',
      },
      { Authorization: `Bearer ${studentToken}` }
    );
    assert.equal(submitRes.status, 201);
    createdSubmissionId = submitRes.json.data.id;

    const teacherList = await api('GET', '/api/teacher/submissions', undefined, {
      Authorization: `Bearer ${teacherToken}`,
    });
    assert.equal(teacherList.status, 200);
    assert.ok(teacherList.json.data.some((s: any) => String(s.id) === String(createdSubmissionId)));

    const gradeRes = await api(
      'PUT',
      `/api/teacher/submissions/${createdSubmissionId}/grade`,
      { score: 96, notes: 'Automated grading check passed' },
      { Authorization: `Bearer ${teacherToken}` }
    );
    assert.equal(gradeRes.status, 200);
    assert.equal(gradeRes.json.data.status, 'Graded');
    assert.equal(gradeRes.json.data.currentScore, 96);

    const studentList = await api('GET', '/api/student/submissions', undefined, {
      Authorization: `Bearer ${studentToken}`,
    });
    assert.equal(studentList.status, 200);
    const updated = studentList.json.data.find((s: any) => String(s.id) === String(createdSubmissionId));
    assert.equal(updated.status, 'Graded');
    assert.equal(updated.currentScore, 96);
  });

  it('7. Superadmin state & health-metrics persist and read accurately from MySQL', async () => {
    const [existingSaRows]: any = await pool.query(
      "SELECT collection_key, payload FROM superadmin_collections WHERE collection_key IN ('generalSettings', 'users')"
    );
    for (const r of existingSaRows) {
      if (r.collection_key === 'generalSettings') {
        hadGeneralSettingsRow = true;
        previousGeneralSettings = JSON.parse(r.payload);
      } else if (r.collection_key === 'users') {
        hadUsersRow = true;
        previousUsersPayload = JSON.parse(r.payload);
      }
    }

    const initialState = await api('GET', '/api/superadmin/state', undefined, {
      Authorization: `Bearer ${superadminToken}`,
    });
    assert.equal(initialState.status, 200);

    const testPayload = {
      platformName: 'ELINGWAY Test Verify',
      supportEmail: 'support@elingway.id',
      defaultTimezone: '(GMT+7) Jakarta',
    };
    const saveRes = await api(
      'PUT',
      '/api/superadmin/collections/generalSettings',
      { data: testPayload },
      { Authorization: `Bearer ${superadminToken}` }
    );
    assert.equal(saveRes.status, 200);

    const afterState = await api('GET', '/api/superadmin/state', undefined, {
      Authorization: `Bearer ${superadminToken}`,
    });
    assert.equal(afterState.status, 200);
    assert.equal(afterState.json.data.generalSettings.platformName, 'ELINGWAY Test Verify');

    const metrics = await api('GET', '/api/superadmin/health-metrics', undefined, {
      Authorization: `Bearer ${superadminToken}`,
    });
    assert.equal(metrics.status, 200);
    // getHealthMetrics counts non-superadmin users (admin, tutor, student >= 3 on clean seeded DB)
    assert.ok(metrics.json.data.tables.users >= 3);
  });

  it('8. Real binary file upload (PDF) and streaming download work end-to-end', async () => {
    const pdfPayload = Buffer.from('%PDF-1.4\n%Elingways Test PDF\n%%EOF', 'utf8');
    const upRes = await fetch(`${BASE_URL}/api/files/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': encodeURIComponent('sample-lesson.pdf'),
        'X-File-Category': 'materials',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: pdfPayload,
    });
    const upJson = await upRes.json();
    assert.equal(upRes.status, 201);
    assert.equal(upJson.success, true);
    uploadedFileId = upJson.data.id;

    const dlRes = await fetch(`${BASE_URL}/api/files/${uploadedFileId}/download`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(dlRes.status, 200);
    const disp = dlRes.headers.get('content-disposition') || '';
    assert.ok(disp.includes('attachment'));
    assert.ok(disp.includes('sample-lesson.pdf'));
    const dlBuf = Buffer.from(await dlRes.arrayBuffer());
    assert.deepEqual(dlBuf, pdfPayload);
  });

  it('9. Magic-byte signature check rejects disguised malicious file upload', async () => {
    const fakePdf = Buffer.from('<script>alert("xss")</script>', 'utf8');
    const res = await fetch(`${BASE_URL}/api/files/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'evil.pdf',
        'X-File-Category': 'submissions',
        Authorization: `Bearer ${studentToken}`,
      },
      body: fakePdf,
    });
    const json = await res.json();
    assert.equal(res.status, 400);
    assert.equal(json.success, false);
  });

  it('10. Server-side pagination returns sliced data and meta for teacher endpoints', async () => {
    const res = await api('GET', '/api/teacher/submissions?page=1&limit=2', undefined, {
      Authorization: `Bearer ${teacherToken}`,
    });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json.data));
    assert.ok(res.json.data.length <= 2);
    assert.equal(res.json.meta.page, 1);
    assert.equal(res.json.meta.limit, 2);
    assert.equal(typeof res.json.meta.total, 'number');
  });

  it('11. File upload endpoint blocks unauthenticated calls when RBAC is enforced', async () => {
    const res = await fetch(`${BASE_URL}/api/files/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'unauth.pdf',
        'X-File-Category': 'materials',
        'X-Enforce-RBAC': 'true',
      },
      body: Buffer.from('%PDF-1.4\nunauth test\n%%EOF', 'utf8'),
    });
    assert.equal(res.status, 401);
  });

  it('12. Student helpdesk support ticket submission persists in MySQL', async () => {
    const res = await api(
      'POST',
      '/api/student/support-tickets',
      {
        subject: 'Automated Test Help Ticket',
        category: 'Technical Issue',
        description: 'Testing end-to-end support ticket persistence.',
      },
      { Authorization: `Bearer ${studentToken}` }
    );
    assert.equal(res.status, 201);
    assert.equal(res.json.success, true);
    assert.ok(String(res.json.data.ticketId).startsWith('#ELW-'));
    createdTicketId = res.json.data.id;
  });

  it('13. Refresh token rotation & logout revocation invalidate active and refresh tokens', async () => {
    await pool.query('DELETE FROM users WHERE email = ?', ['logout-test@elingway.id']);
    const hash = await bcrypt.hash('password123', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'student', 1, 1)`,
      ['Logout Test Student', 'logout-test@elingway.id', hash]
    );
    tempUserIds.push(ins.insertId);

    const loginRes = await api('POST', '/api/auth/login', {
      email: 'logout-test@elingway.id',
      password: 'password123',
    });
    assert.equal(loginRes.status, 200);
    const refresh1 = loginRes.json.data.refreshToken;

    const rotRes = await api('POST', '/api/auth/refresh', { refreshToken: refresh1 });
    assert.equal(rotRes.status, 200);
    const token2 = rotRes.json.data.token;
    const refresh2 = rotRes.json.data.refreshToken;
    assert.ok(refresh2 && refresh2 !== refresh1);

    // Replaying used refresh token must fail
    const replayRes = await api('POST', '/api/auth/refresh', { refreshToken: refresh1 });
    assert.equal(replayRes.status, 401);

    // Logout must revoke both access token (tokenVersion) and rotated refresh token
    const logoutRes = await api(
      'POST',
      '/api/auth/logout',
      { refreshToken: refresh2 },
      { Authorization: `Bearer ${token2}` }
    );
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await api('GET', '/api/auth/me', undefined, {
      Authorization: `Bearer ${token2}`,
    });
    assert.equal(meAfterLogout.status, 401);

    const refreshAfterLogout = await api('POST', '/api/auth/refresh', {
      refreshToken: refresh2,
    });
    assert.equal(refreshAfterLogout.status, 401);
  });

  it('14. File category RBAC blocks student materials upload & IDOR blocks reading another student submission', async () => {
    const studentMaterialsRes = await fetch(`${BASE_URL}/api/files/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'student-material.pdf',
        'X-File-Category': 'materials',
        'X-Enforce-RBAC': 'true',
        Authorization: `Bearer ${studentToken}`,
      },
      body: Buffer.from('%PDF-1.4\nblocked\n%%EOF', 'utf8'),
    });
    assert.equal(studentMaterialsRes.status, 403);

    const subUpRes = await fetch(`${BASE_URL}/api/files/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': 'rina-private-work.pdf',
        'X-File-Category': 'submissions',
        Authorization: `Bearer ${studentToken}`,
      },
      body: Buffer.from('%PDF-1.4\nPrivate Work\n%%EOF', 'utf8'),
    });
    const subUpJson = await subUpRes.json();
    assert.equal(subUpRes.status, 201);
    const subFileId = subUpJson.data.id;
    tempUploadIds.push(subFileId);

    await pool.query('DELETE FROM users WHERE email = ?', ['student-b@elingway.id']);
    const hash = await bcrypt.hash('password123', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'student', 1, 1)`,
      ['Other Student', 'student-b@elingway.id', hash]
    );
    tempUserIds.push(ins.insertId);

    const otherLogin = await api('POST', '/api/auth/login', {
      email: 'student-b@elingway.id',
      password: 'password123',
    });
    const otherToken = otherLogin.json.data.token;

    const idorDownload = await fetch(`${BASE_URL}/api/files/${subFileId}/download`, {
      headers: {
        Authorization: `Bearer ${otherToken}`,
        'X-Enforce-RBAC': 'true',
      },
    });
    assert.equal(idorDownload.status, 403);

    const teacherDownload = await fetch(`${BASE_URL}/api/files/${subFileId}/download`, {
      headers: {
        Authorization: `Bearer ${teacherToken}`,
        'X-Enforce-RBAC': 'true',
      },
    });
    assert.equal(teacherDownload.status, 200);
  });

  it('15. Admin Zod validation rejects empty program & CSV export sanitizes formula injection', async () => {
    const badProgram = await api(
      'POST',
      '/api/admin/programs',
      { name: '' },
      { Authorization: `Bearer ${superadminToken}` }
    );
    assert.equal(badProgram.status, 400);

    await pool.query('DELETE FROM learners WHERE learner_id = ? AND institution_id = 1', ['TEST-CSV-1']);
    const [ins]: any = await pool.query(
      `INSERT INTO learners (learner_id, name, email, program, class_name, progress, attendance, avg_score, status, join_date, institution_id)
       VALUES (?, ?, ?, ?, ?, 0, 100, 0, 'Active', CURDATE(), 1)`,
      ['TEST-CSV-1', '=CMD|calc', 'csvtest@ush.ac.id', 'TOEFL', 'TOEFL-01']
    );
    tempLearnerIds.push(ins.insertId);

    const csvRes = await fetch(`${BASE_URL}/api/admin/learners/export/csv`, {
      headers: { Authorization: `Bearer ${superadminToken}` },
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('"\'=CMD|calc"'));
  });

  it('16. Multi-tenant isolation scopes Admin overview, settings, and audit logs to institutionId', async () => {
    await pool.query('DELETE FROM users WHERE email = ?', ['admin-inst2@elingway.id']);
    const hash = await bcrypt.hash('password123', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'admin', 2, 1)`,
      ['Inst 2 Admin', 'admin-inst2@elingway.id', hash]
    );
    tempUserIds.push(ins.insertId);

    const inst2Login = await api('POST', '/api/auth/login', {
      email: 'admin-inst2@elingway.id',
      password: 'password123',
    });
    const inst2Token = inst2Login.json.data.token;

    const overviewRes = await api('GET', '/api/admin/overview', undefined, {
      Authorization: `Bearer ${inst2Token}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(overviewRes.status, 200);
    assert.equal(overviewRes.json.data.programs.length, 0);
    assert.equal(overviewRes.json.data.stats[0].value, '0');

    const settingsRes = await api('GET', '/api/admin/settings', undefined, {
      Authorization: `Bearer ${inst2Token}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(settingsRes.status, 200);
    assert.equal(settingsRes.json.data.institutionName, '');

    const auditRes = await api('GET', '/api/admin/audit-logs', undefined, {
      Authorization: `Bearer ${inst2Token}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.json.data.every((row: any) => Number(row.institution_id) === 2));
  });

  it('17. Student tickets appear in GET /student/support-tickets & Admin support; Teacher reads announcements', async () => {
    const studentTickets = await api('GET', '/api/student/support-tickets', undefined, {
      Authorization: `Bearer ${studentToken}`,
    });
    assert.equal(studentTickets.status, 200);
    assert.ok(
      studentTickets.json.data.some((t: any) => String(t.id) === String(createdTicketId))
    );

    const adminSupport = await api('GET', '/api/admin/support', undefined, {
      Authorization: `Bearer ${superadminToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(adminSupport.status, 200);
    assert.ok(
      adminSupport.json.data.tickets.some((t: any) => t.subject === 'Automated Test Help Ticket')
    );

    const teacherAnnouncements = await api('GET', '/api/admin/announcements', undefined, {
      Authorization: `Bearer ${teacherToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(teacherAnnouncements.status, 200);
  });

  it('18. Superadmin users collection syncs into MySQL users & enforces optimistic locking 409', async () => {
    const conflictRes = await api(
      'PUT',
      '/api/superadmin/collections/generalSettings',
      { data: { platformName: 'Conflict' }, expectedVersion: 999999 },
      { Authorization: `Bearer ${superadminToken}` }
    );
    assert.equal(conflictRes.status, 409);

    const syncRes = await api(
      'PUT',
      '/api/superadmin/collections/users',
      {
        data: [
          {
            id: 'sync-1',
            name: 'Synced Tutor User',
            email: 'synced-tutor@elingway.id',
            role: 'Teacher',
            status: 'Active',
            institutionId: 1,
          },
        ],
      },
      { Authorization: `Bearer ${superadminToken}` }
    );
    assert.equal(syncRes.status, 200);

    const [rows]: any = await pool.query(
      'SELECT name, role, is_active FROM users WHERE email = ? LIMIT 1',
      ['synced-tutor@elingway.id']
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, 'Synced Tutor User');
    assert.equal(rows[0].role, 'tutor');
    assert.equal(rows[0].is_active, 1);
  });

  it('19. Composite multi-tenant UNIQUE allows identical learnerId across different institutions', async () => {
    const adminLogin = await api('POST', '/api/auth/login', {
      email: 'karin@ush.ac.id',
      password: 'password123',
    });
    assert.equal(adminLogin.status, 200);
    const inst1Token = adminLogin.json.data.token;

    const inst2Email = `inst2-uniq-${Date.now()}@campus2.ac.id`;
    const passHash = await bcrypt.hash('Campus2Pass123!', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'admin', 2, 1)`,
      ['Campus 2 Unique Test Admin', inst2Email, passHash]
    );
    tempUserIds.push(Number(ins.insertId));

    const inst2Login = await api('POST', '/api/auth/login', {
      email: inst2Email,
      password: 'Campus2Pass123!',
    });
    assert.equal(inst2Login.status, 200);
    const inst2Token = inst2Login.json.data.token;

    const sharedLid = `SHARED-${Date.now().toString().slice(-6)}`;
    const res1 = await api(
      'POST',
      '/api/admin/learners',
      {
        learnerId: sharedLid,
        name: 'Campus 1 Shared Learner',
        email: `c1-${Date.now()}@ush.ac.id`,
        program: 'General English (USH)',
        className: 'GE-03',
      },
      { Authorization: `Bearer ${inst1Token}`, 'X-Enforce-RBAC': 'true' }
    );
    assert.equal(res1.status, 201);
    tempLearnerIds.push(Number(res1.json.data.id));

    const res2 = await api(
      'POST',
      '/api/admin/learners',
      {
        learnerId: sharedLid,
        name: 'Campus 2 Shared Learner',
        email: `c2-${Date.now()}@campus2.ac.id`,
        program: 'General English (USH)',
        className: 'GE-03',
      },
      { Authorization: `Bearer ${inst2Token}`, 'X-Enforce-RBAC': 'true' }
    );
    assert.equal(res2.status, 201);
    tempLearnerIds.push(Number(res2.json.data.id));
  });

  it('20. Intra-tenant tutor ownership guard blocks unassigned tutor from writing to another class', async () => {
    const tutorBEmail = `tutorb-${Date.now()}@tutor.ush.ac.id`;
    const passHash = await bcrypt.hash('TutorBPass123!', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'tutor', 1, 1)`,
      ['Unassigned Tutor B', tutorBEmail, passHash]
    );
    tempUserIds.push(Number(ins.insertId));

    const tutorBLogin = await api('POST', '/api/auth/login', {
      email: tutorBEmail,
      password: 'TutorBPass123!',
    });
    assert.equal(tutorBLogin.status, 200);
    const tutorBToken = tutorBLogin.json.data.token;

    const blockedMat = await api(
      'POST',
      '/api/teacher/materials',
      {
        title: 'Unauthorized Class Material',
        classCode: 'TOEFL-01',
      },
      { Authorization: `Bearer ${tutorBToken}`, 'X-Enforce-RBAC': 'true' }
    );
    assert.equal(blockedMat.status, 403);

    const blockedFb = await api(
      'POST',
      '/api/teacher/feedbacks',
      {
        studentName: 'Rina Wijaya',
        classCode: 'TOEFL-01',
        category: 'Writing',
        text: 'Unauthorized cross-tutor feedback',
      },
      { Authorization: `Bearer ${tutorBToken}`, 'X-Enforce-RBAC': 'true' }
    );
    assert.equal(blockedFb.status, 403);

    const ownerFb = await api(
      'POST',
      '/api/teacher/feedbacks',
      {
        studentName: 'Rina Wijaya',
        studentEmail: 'rina@student.ush.ac.id',
        classCode: 'TOEFL-01',
        category: 'Writing',
        text: 'Authorized feedback from assigned class tutor',
      },
      { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' }
    );
    assert.equal(ownerFb.status, 201);
    tempFeedbackIds.push(Number(ownerFb.json.data.id));
  });

  it('21. Submission validates fileId ownership & failed login attempts are recorded in audit_logs', async () => {
    // Missing fileId must return 404
    const missingFileRes = await api(
      'POST',
      '/api/student/submissions',
      {
        taskTitle: 'Fake FileId Assignment',
        classCode: 'TOEFL-01',
        fileAttachment: 'missing.pdf',
        fileId: '00000000-0000-0000-0000-000000000000',
      },
      { Authorization: `Bearer ${studentToken}` }
    );
    assert.equal(missingFileRes.status, 404);

    // Failed login attempt must write an audit log entry
    const failEmail = `audit-fail-${Date.now()}@student.ush.ac.id`;
    const badLogin = await api('POST', '/api/auth/login', {
      email: failEmail,
      password: 'WrongPassword123',
    });
    assert.equal(badLogin.status, 401);

    const [auditRows]: any = await pool.query(
      'SELECT action, resource, details FROM audit_logs WHERE user_name = ? AND action = ? ORDER BY id DESC LIMIT 1',
      [failEmail, 'LOGIN']
    );
    assert.equal(auditRows.length, 1);
    assert.ok(String(auditRows[0].details).includes('Failed login attempt'));
    await pool.query('DELETE FROM audit_logs WHERE user_name = ?', [failEmail]);
  });

  it('22. Admin PATCH/DELETE endpoints persist status updates and deletions for tutors, courses, assessments, and announcements', async () => {
    const authHeader = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };

    // 1. Tutor create -> status PATCH -> DELETE
    const createTut = await api(
      'POST',
      '/api/admin/tutors',
      {
        name: 'Temp Test Tutor',
        email: `tut-test-${Date.now()}@tutor.ush.ac.id`,
        specialization: 'Academic Writing',
        status: 'Active',
      },
      authHeader
    );
    assert.equal(createTut.status, 201);
    const tutId = createTut.json.data.id;

    const patchTut = await api('PATCH', `/api/admin/tutors/${tutId}/status`, { status: 'On Leave' }, authHeader);
    assert.equal(patchTut.status, 200);

    const delTut = await api('DELETE', `/api/admin/tutors/${tutId}`, undefined, authHeader);
    assert.equal(delTut.status, 200);

    // 2. Course create -> status PATCH -> DELETE
    const createCrs = await api(
      'POST',
      '/api/admin/courses',
      {
        title: 'Temp Automated Course',
        category: 'General',
        program: 'General English (USH)',
        description: 'Temporary course for PATCH/DELETE test',
        status: 'Draft',
      },
      authHeader
    );
    assert.equal(createCrs.status, 201);
    const crsId = createCrs.json.data.id;

    const patchCrs = await api('PATCH', `/api/admin/courses/${crsId}/status`, { status: 'Published' }, authHeader);
    assert.equal(patchCrs.status, 200);

    const delCrs = await api('DELETE', `/api/admin/courses/${crsId}`, undefined, authHeader);
    assert.equal(delCrs.status, 200);

    // 3. Assessment create -> status PATCH -> DELETE
    const createAss = await api(
      'POST',
      '/api/admin/assessments',
      {
        title: 'Temp Automated Assessment',
        type: 'Quiz',
        program: 'General English (USH)',
        className: 'GE-03',
        dueDate: '2026-05-01',
        status: 'Draft',
      },
      authHeader
    );
    assert.equal(createAss.status, 201);
    const assId = createAss.json.data.id;

    const patchAss = await api(
      'PATCH',
      `/api/admin/assessments/${assId}/status`,
      { status: 'Scheduled', dueDate: '2026-06-15' },
      authHeader
    );
    assert.equal(patchAss.status, 200);

    const delAss = await api('DELETE', `/api/admin/assessments/${assId}`, undefined, authHeader);
    assert.equal(delAss.status, 200);

    // 4. Announcement create -> status PATCH -> DELETE
    const createAnn = await api(
      'POST',
      '/api/admin/announcements',
      {
        title: 'Temp Automated Announcement',
        content: 'Testing status update and deletion persistence',
        status: 'Draft',
      },
      authHeader
    );
    assert.equal(createAnn.status, 201);
    const annId = createAnn.json.data.id;

    const patchAnn = await api('PATCH', `/api/admin/announcements/${annId}/status`, { status: 'Published' }, authHeader);
    assert.equal(patchAnn.status, 200);

    const delAnn = await api('DELETE', `/api/admin/announcements/${annId}`, undefined, authHeader);
    assert.equal(delAnn.status, 200);
  });

  it('23. Student Calendar & My Progress endpoints return live MySQL schedule/assessments and persist student goals', async () => {
    const authHeader = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    const calRes = await api('GET', '/api/student/calendar', undefined, authHeader);
    assert.equal(calRes.status, 200);
    assert.ok(Array.isArray(calRes.json.data.events));

    const goalTitle = `Master Academic Writing ${Date.now()}`;
    const createGoalRes = await api(
      'POST',
      '/api/student/goals',
      {
        title: goalTitle,
        subtitle: 'Write 5 TOEFL essays',
        targetDate: '30 Aug 2026',
      },
      authHeader
    );
    assert.equal(createGoalRes.status, 201);
    const createdGoalId = createGoalRes.json.data.id;

    const progRes = await api('GET', '/api/student/progress', undefined, authHeader);
    assert.equal(progRes.status, 200);
    assert.equal(typeof progRes.json.data.overallPercentage, 'number');
    assert.ok(Array.isArray(progRes.json.data.assessmentRecords));
    assert.ok(
      progRes.json.data.goals.some((g: any) => String(g.id) === String(createdGoalId) && g.title === goalTitle)
    );

    await pool.query('DELETE FROM student_goals WHERE id = ?', [createdGoalId]);
  });

  it('24. Cross-portal synchronization: Admin class, learner, and feedback propagate to Teacher and Student views', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    // 1. Admin schedules a new class -> propagates to Student Calendar & Teacher Schedules
    const clsName = `Synced Class ${Date.now()}`;
    const createCls = await api(
      'POST',
      '/api/admin/classes',
      {
        name: clsName,
        program: 'TOEFL ITP Preparation',
        tutor: 'Dr. Maya Lin, M.Hum.',
        scheduleDay: 'Jumat',
        scheduleTime: '15:00 - 16:30',
        mode: 'Online',
        capacity: 25,
        room: 'Zoom Sync Room',
      },
      adminAuth
    );
    assert.equal(createCls.status, 201);
    const clsId = createCls.json.data.id;
    const clsCode = createCls.json.data.classCode || clsName;

    const [tempCalEnroll]: any = await pool.query(
      `INSERT INTO teacher_students (student_id_code, name, email, class_code, program, status, institution_id)
       VALUES (?, 'Rina Wijaya', 'rina@student.ush.ac.id', ?, 'TOEFL ITP Preparation', 'Active', 1)`,
      [`CAL-SYNC-${Date.now().toString().slice(-5)}`, clsCode]
    );
    tempTeacherStudentIds.push(Number(tempCalEnroll.insertId));

    const patchCls = await api('PATCH', `/api/admin/classes/${clsId}/status`, { status: 'Ongoing' }, adminAuth);
    assert.equal(patchCls.status, 200);

    const calRes = await api('GET', '/api/student/calendar', undefined, studentAuth);
    assert.equal(calRes.status, 200);
    assert.ok(calRes.json.data.events.some((ev: any) => String(ev.title).includes(clsName)));

    // 2. Admin adds a learner -> propagates to Teacher Student Roster
    const syncLearnerId = `SYNC-${Date.now().toString().slice(-5)}`;
    const syncLearnerEmail = `sync-learner-${Date.now()}@student.ush.ac.id`;
    const createLrn = await api(
      'POST',
      '/api/admin/learners',
      {
        learnerId: syncLearnerId,
        name: 'Cross Portal Synced Student',
        email: syncLearnerEmail,
        program: 'TOEFL ITP Preparation',
        className: 'TOEFL-01',
        status: 'Active',
      },
      adminAuth
    );
    assert.equal(createLrn.status, 201);
    const lrnId = createLrn.json.data.id;

    const teacherRoster = await api('GET', '/api/teacher/students?limit=200', undefined, teacherAuth);
    assert.equal(teacherRoster.status, 200);
    assert.ok(teacherRoster.json.data.some((s: any) => s.studentId === syncLearnerId));

    // 3. Admin creates MasterFeedback for Rina Wijaya -> propagates to Student MasterFeedback
    const fbComment = `Admin cross-portal feedback ${Date.now()}`;
    const createFb = await api(
      'POST',
      '/api/admin/feedbacks',
      {
        learnerName: 'Rina Wijaya',
        activityTitle: 'Cross Portal Essay Check',
        activityType: 'Writing',
        programClass: 'TOEFL ITP Preparation - TOEFL-01',
        status: 'Feedback Given',
        score: 94,
        feedbackText: fbComment,
      },
      adminAuth
    );
    assert.equal(createFb.status, 201);
    const fbId = createFb.json.data.id;

    const studentFb = await api('GET', '/api/student/feedbacks', undefined, studentAuth);
    assert.equal(studentFb.status, 200);
    assert.ok(studentFb.json.data.tutorFeedbacks.some((f: any) => f.summary === fbComment));

    // Cleanup all synced records via Admin DELETE endpoints
    const delFb = await api('DELETE', `/api/admin/feedbacks/${fbId}`, undefined, adminAuth);
    assert.equal(delFb.status, 200);
    await pool.query('DELETE FROM teacher_feedbacks WHERE feedback_text = ?', [fbComment]);

    const delLrn = await api('DELETE', `/api/admin/learners/${lrnId}`, undefined, adminAuth);
    assert.equal(delLrn.status, 200);

    const delCls = await api('DELETE', `/api/admin/classes/${clsId}`, undefined, adminAuth);
    assert.equal(delCls.status, 200);
  });

  it('25. Admin Settings User Management persists invited admin team accounts in MySQL users table', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const inviteEmail = `invited-pm-${Date.now()}@ush.ac.id`;

    const inviteRes = await api(
      'POST',
      '/api/admin/users',
      {
        name: 'Invited Program Coordinator',
        email: inviteEmail,
        role: 'Coordinator',
        password: 'AdminInvite123!',
      },
      adminAuth
    );
    assert.equal(inviteRes.status, 201);

    const listRes = await api('GET', '/api/admin/users', undefined, adminAuth);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.json.data.some((u: any) => u.email === inviteEmail));

    await pool.query('DELETE FROM users WHERE email = ?', [inviteEmail]);
  });

  it('26. Two-way reverse sync: Student step progress & Teacher feedback/grading propagate back to Admin tables', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    // 1. Student updates learning step progress -> updates Admin learners.progress
    const stepRes = await api(
      'PUT',
      '/api/student/learning-progress/1',
      { status: 'Completed', progress: 100 },
      studentAuth
    );
    assert.equal(stepRes.status, 200);
    assert.equal(typeof stepRes.json.data.overallProgress, 'number');

    // 2. Teacher sends MasterFeedback -> propagates back to Admin GET /api/admin/feedbacks
    const reverseFbText = `Teacher reverse synced feedback ${Date.now()}`;
    const tFbRes = await api(
      'POST',
      '/api/teacher/feedbacks',
      {
        studentName: 'Rina Wijaya',
        studentEmail: 'rina@student.ush.ac.id',
        classCode: 'TOEFL-01',
        category: 'Speaking Fluency',
        text: reverseFbText,
      },
      teacherAuth
    );
    assert.equal(tFbRes.status, 201);
    tempFeedbackIds.push(Number(tFbRes.json.data.id));

    const adminFbs = await api('GET', '/api/admin/feedbacks', undefined, adminAuth);
    assert.equal(adminFbs.status, 200);
    const syncedAdminFb = adminFbs.json.data.find((f: any) => f.feedbackText === reverseFbText);
    assert.ok(syncedAdminFb);

    // Cleanup reverse-synced Admin feedback
    await pool.query('DELETE FROM feedbacks WHERE id = ?', [syncedAdminFb.id]);
  });

  it('27. Student LearnSpace & Meet Eling AI Chat endpoints return published content and persist AI chat history in MySQL', async () => {
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    const lsRes = await api('GET', '/api/student/learnspace', undefined, studentAuth);
    assert.equal(lsRes.status, 200);
    assert.ok(Array.isArray(lsRes.json.data.videos));
    assert.ok(Array.isArray(lsRes.json.data.materials));

    const msgText = `How do I improve my grammar in Unit 3? (${Date.now()})`;
    const sendRes = await api(
      'POST',
      '/api/student/ai-chat',
      {
        message: msgText,
        contextModule: 'meet-eling',
      },
      studentAuth
    );
    assert.equal(sendRes.status, 201);
    assert.ok(String(sendRes.json.data.aiReply).includes('subject-verb agreement'));
    const chatId = sendRes.json.data.id;

    const histRes = await api('GET', '/api/student/ai-chat?contextModule=meet-eling', undefined, studentAuth);
    assert.equal(histRes.status, 200);
    assert.ok(histRes.json.data.some((c: any) => String(c.id) === String(chatId) && c.userMessage === msgText));

    await pool.query('DELETE FROM student_ai_chats WHERE id = ?', [chatId]);
  });

  it('28. Superadmin security-logs endpoint streams live MySQL audit_logs with categorized tab groups', async () => {
    const saAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const logsRes = await api('GET', '/api/superadmin/security-logs', undefined, saAuth);
    assert.equal(logsRes.status, 200);
    assert.ok(Array.isArray(logsRes.json.data));
    assert.ok(logsRes.json.data.length > 0);
    assert.ok(logsRes.json.data[0].id.startsWith('db-log-'));
  });

  it('29. Superadmin state merges relational support_tickets and syncs Resolved status back to Student/Admin MySQL tickets', async () => {
    const saAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    const createTkt = await api(
      'POST',
      '/api/student/support-tickets',
      {
        subject: 'Superadmin Sync Test Ticket',
        category: 'Technical Support',
        description: 'Testing two-way ticket sync between Student and Superadmin',
      },
      studentAuth
    );
    assert.equal(createTkt.status, 201);
    const tktId = createTkt.json.data.id;
    const tktCode = createTkt.json.data.ticketId;

    // 1. Superadmin GET /api/superadmin/state includes the newly created relational ticket
    const stateRes = await api('GET', '/api/superadmin/state', undefined, saAuth);
    assert.equal(stateRes.status, 200);
    const mergedTicket = (stateRes.json.data.tickets || []).find((t: any) => t.ticketCode === tktCode);
    assert.ok(mergedTicket);

    // 2. Superadmin marks the ticket Resolved -> updates MySQL support_tickets.status
    const saveRes = await api(
      'PUT',
      '/api/superadmin/collections/tickets',
      {
        data: [{ ...mergedTicket, status: 'Resolved', statusTone: 'green' }],
      },
      saAuth
    );
    assert.equal(saveRes.status, 200);

    const [checkRows]: any = await pool.query('SELECT status FROM support_tickets WHERE id = ? LIMIT 1', [tktId]);
    assert.equal(checkRows[0]?.status, 'Resolved');

    await pool.query('DELETE FROM support_tickets WHERE id = ?', [tktId]);
    await pool.query('DELETE FROM superadmin_collections WHERE collection_key = ?', ['tickets']);
  });

  it('30. Forgot Password & Reset Password token flow resets password and invalidates old sessions', async () => {
    const resetUserEmail = `reset-flow-${Date.now()}@student.ush.ac.id`;
    const initialHash = await bcrypt.hash('OldPass123!', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'student', 1, 1)`,
      ['Reset Flow Student', resetUserEmail, initialHash]
    );
    const userId = Number(ins.insertId);
    tempUserIds.push(userId);

    // 1. Request password reset token
    const forgotRes = await api('POST', '/api/auth/forgot-password', { email: resetUserEmail });
    assert.equal(forgotRes.status, 200);
    assert.equal(forgotRes.json.data.resetRequested, true);
    const resetToken = forgotRes.json.data.resetToken;
    assert.ok(typeof resetToken === 'string' && resetToken.length === 64);
    assert.match(resetToken, /^[a-f0-9]{64}$/i);

    // 2. Complete password reset with token
    const resetRes = await api('POST', '/api/auth/reset-password', {
      token: resetToken,
      newPassword: 'NewResetPassword456!',
    });
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.json.data.passwordReset, true);

    // 3. Reusing the same token must fail with 400
    const reuseRes = await api('POST', '/api/auth/reset-password', {
      token: resetToken,
      newPassword: 'AnotherPassword789!',
    });
    assert.equal(reuseRes.status, 400);

    // 4. Login with new password succeeds
    const loginRes = await api('POST', '/api/auth/login', {
      email: resetUserEmail,
      password: 'NewResetPassword456!',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.json.data.token);

    await pool.query('DELETE FROM password_reset_tokens WHERE user_id = ?', [userId]);
  });

  it('31. Server-side quiz grading computes authoritative score from answer key when score is omitted', async () => {
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    const correctAttempt = await api(
      'PUT',
      '/api/student/quiz/unit3-vocab',
      { selectedOption: 'B', currentQuestion: 1, attemptsUsed: 1 },
      studentAuth
    );
    assert.equal(correctAttempt.status, 200);
    assert.equal(correctAttempt.json.data.score, 100);
  });

  it('32. Superadmin state merges relational programs, courses, and assessments from MySQL tables', async () => {
    const saAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const stateRes = await api('GET', '/api/superadmin/state', undefined, saAuth);
    assert.equal(stateRes.status, 200);
    assert.ok(Array.isArray(stateRes.json.data.programs) && stateRes.json.data.programs.length > 0);
    assert.ok(Array.isArray(stateRes.json.data.contentRecords));
    assert.ok(Array.isArray(stateRes.json.data.assessmentRecords));
  });

  it('33. Admin Classes & Scheduling Recurring Rules persist and toggle in MySQL', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };

    const createRule = await api(
      'POST',
      '/api/admin/classes/recurring',
      {
        className: 'Weekly TOEFL Drill',
        program: 'TOEFL ITP Preparation',
        tutor: 'Dr. Maya Lin, M.Hum.',
        pattern: 'Every Mon & Wed',
        timeRange: '10:00 - 11:30',
      },
      adminAuth
    );
    assert.equal(createRule.status, 201);
    const ruleId = createRule.json.data.id;

    const toggleRes = await api('PATCH', `/api/admin/classes/recurring/${ruleId}/toggle`, undefined, adminAuth);
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.json.data.active, false);

    const listRes = await api('GET', '/api/admin/classes/recurring', undefined, adminAuth);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.json.data.some((r: any) => String(r.id) === String(ruleId) && r.active === false));

    await pool.query('DELETE FROM recurring_class_rules WHERE id = ?', [ruleId]);
  });

  it('34. Admin SMF Monitoring Interventions persist in MySQL and load in GET /api/admin/smf', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };

    const createInt = await api(
      'POST',
      '/api/admin/smf/interventions',
      {
        title: 'Targeted Speaking Clinic',
        targetGroup: 'At-Risk Learners (GE-03)',
        phase: 'Mid-Semester',
      },
      adminAuth
    );
    assert.equal(createInt.status, 201);
    const intId = createInt.json.data.id;

    const smfRes = await api('GET', '/api/admin/smf', undefined, adminAuth);
    assert.equal(smfRes.status, 200);
    assert.ok(
      (smfRes.json.data.interventions || []).some(
        (i: any) => String(i.id) === String(intId) && i.title === 'Targeted Speaking Clinic'
      )
    );

    await pool.query('DELETE FROM smf_interventions WHERE id = ?', [intId]);
  });

  it('35. Admin Settings PUT /api/admin/settings accepts SettingsView form shape (name, type, phone) and persists in MySQL', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };

    const updateRes = await api(
      'PUT',
      '/api/admin/settings',
      {
        name: 'Universitas Sugeng Hartono (USH)',
        type: 'Higher Education Institution',
        address: 'Jl. Pendidikan No. 1, Solo, Jawa Tengah, Indonesia',
        website: 'https://ush.ac.id',
        contactEmail: 'info@ush.ac.id',
        phone: '+62 271 888999',
        description: 'Official English LMS of USH',
        platformName: 'ELINGWAY USH',
      },
      adminAuth
    );
    assert.equal(updateRes.status, 200);

    const getRes = await api('GET', '/api/admin/settings', undefined, adminAuth);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.json.data.institutionName, 'Universitas Sugeng Hartono (USH)');
    assert.equal(getRes.json.data.contactPhone, '+62 271 888999');
  });

  it('36. Course approval flow: Admin creates course -> Pending Approval (hidden from Student) -> Superadmin approves -> appears in Student LearnSpace', async () => {
    const adminLogin = await api('POST', '/api/auth/login', {
      email: 'karin@ush.ac.id',
      password: 'password123',
    });
    assert.equal(adminLogin.status, 200);
    const adminAuth = {
      Authorization: `Bearer ${adminLogin.json.data.token}`,
      'X-Enforce-RBAC': 'true',
    };
    const superAuth = {
      Authorization: `Bearer ${superadminToken}`,
      'X-Enforce-RBAC': 'true',
    };
    const studentAuth = {
      Authorization: `Bearer ${studentToken}`,
      'X-Enforce-RBAC': 'true',
    };

    const uniqueTitle = `Approval Flow Course ${Date.now()}`;

    // 1. Per PRD RBAC: Admin cannot directly create/mutate main course structure (403)
    const adminBlockedCreate = await api(
      'POST',
      '/api/admin/courses',
      {
        title: uniqueTitle,
        category: 'Speaking',
        program: 'SHINE Program',
        description: 'Blocked for Admin per PRD',
        unitsCount: 6,
        status: 'Pending Approval',
      },
      adminAuth
    );
    assert.equal(adminBlockedCreate.status, 403);

    // 2. Superadmin creates course as Pending Approval -> hidden from Student until approved
    const createRes = await api(
      'POST',
      '/api/admin/courses',
      {
        title: uniqueTitle,
        category: 'Speaking',
        program: 'SHINE Program',
        description: 'End-to-end approval flow verification course',
        unitsCount: 6,
        status: 'Pending Approval',
      },
      superAuth
    );
    assert.equal(createRes.status, 201);
    const courseId = createRes.json.data.id;
    assert.equal(createRes.json.data.status, 'Pending Approval');

    // 3. Admin cannot directly self-publish via PATCH /status
    const selfPublishRes = await api(
      'PATCH',
      `/api/admin/courses/${courseId}/status`,
      { status: 'Published' },
      adminAuth
    );
    assert.equal(selfPublishRes.status, 403);

    // 4. Student LearnSpace must NOT show the course before Superadmin approval
    const studentBefore = await api('GET', '/api/student/learnspace', undefined, studentAuth);
    assert.equal(studentBefore.status, 200);
    assert.ok(
      !(studentBefore.json.data.videos || []).some((v: any) => v.title === uniqueTitle),
      'Unapproved course must not appear in Student LearnSpace'
    );

    // 5. Superadmin sees course as Pending Approval and approves it
    const stateBefore = await api('GET', '/api/superadmin/state', undefined, superAuth);
    assert.equal(stateBefore.status, 200);
    const contentRecords: any[] = stateBefore.json.data.contentRecords || [];
    const targetItem = contentRecords.find((c: any) => c.id === `db-crs-${courseId}`);
    assert.ok(targetItem, 'Superadmin state must include the newly created course');
    assert.equal(targetItem.status, 'Pending Approval');

    const updatedRecords = contentRecords.map((c: any) =>
      c.id === `db-crs-${courseId}` ? { ...c, status: 'Published' } : c
    );
    const saveRes = await api(
      'PUT',
      '/api/superadmin/collections/contentRecords',
      { data: updatedRecords },
      superAuth
    );
    assert.equal(saveRes.status, 200);

    // 6. Student LearnSpace NOW shows the approved course
    const studentAfter = await api('GET', '/api/student/learnspace', undefined, studentAuth);
    assert.equal(studentAfter.status, 200);
    assert.ok(
      (studentAfter.json.data.videos || []).some((v: any) => v.title === uniqueTitle),
      'Superadmin-approved course must appear in Student LearnSpace'
    );

    // Cleanup
    await api('DELETE', `/api/admin/courses/${courseId}`, undefined, superAuth);
    await api(
      'PUT',
      '/api/superadmin/collections/contentRecords',
      { data: contentRecords.filter((c: any) => c.id !== `db-crs-${courseId}`) },
      superAuth
    );
  });

  it('37. Unified 5 Assessment categories persist in MySQL and sync to Student Calendar', async () => {
    const superAuth = {
      Authorization: `Bearer ${superadminToken}`,
      'X-Enforce-RBAC': 'true',
    };
    const studentAuth = {
      Authorization: `Bearer ${studentToken}`,
      'X-Enforce-RBAC': 'true',
    };

    const categories = ['Form-focused Task', 'Individual Assignment', 'Group Assignment', 'Achievement Test'];
    const createdIds: number[] = [];

    for (const cat of categories) {
      const title = `Unified ${cat} ${Date.now()}`;
      const res = await api(
        'POST',
        '/api/admin/assessments',
        {
          title,
          type: cat,
          program: 'SHINE Program',
          className: 'GE-01',
          dueDate: '2026-06-15',
          totalSubmissions: 25,
          status: 'Active',
        },
        superAuth
      );
      assert.equal(res.status, 201, `Failed creating ${cat}`);
      createdIds.push(Number(res.json.data.id));
    }

    const calRes = await api('GET', '/api/student/calendar', undefined, studentAuth);
    assert.equal(calRes.status, 200);
    const events: any[] = calRes.json.data.events || [];
    for (let i = 0; i < categories.length; i++) {
      const match = events.find(
        (e: any) => e.id === `assess-${createdIds[i]}` || e.id === `db-assess-${createdIds[i]}`
      );
      assert.ok(match, `Student calendar must contain ${categories[i]}`);
      assert.equal(match.categoryLabel, categories[i]);
    }

    for (const id of createdIds) {
      await api('DELETE', `/api/admin/assessments/${id}`, undefined, superAuth);
    }
  });

  it('38. Dynamic catalogCategories: Superadmin adds custom category -> GET /api/catalog/categories -> Superadmin creates Assessment with it', async () => {
    const superAuth = {
      Authorization: `Bearer ${superadminToken}`,
      'X-Enforce-RBAC': 'true',
    };

    const initialCatRes = await api('GET', '/api/catalog/categories');
    assert.equal(initialCatRes.status, 200);
    const origData = initialCatRes.json.data;
    assert.ok(Array.isArray(origData.assessmentCategories) && origData.assessmentCategories.length >= 5);

    const customCat = `Peer Review ${Date.now()}`;
    const updatedCats = {
      ...origData,
      assessmentCategories: [
        ...origData.assessmentCategories,
        { label: customCat, tone: 'teal' },
      ],
    };
    const saveRes = await api(
      'PUT',
      '/api/superadmin/collections/catalogCategories',
      { data: updatedCats },
      superAuth
    );
    assert.equal(saveRes.status, 200);

    const afterCatRes = await api('GET', '/api/catalog/categories');
    assert.equal(afterCatRes.status, 200);
    assert.ok(
      afterCatRes.json.data.assessmentCategories.some((c: any) => c.label === customCat)
    );

    const createAssRes = await api(
      'POST',
      '/api/admin/assessments',
      {
        title: `Dynamic ${customCat}`,
        type: customCat,
        program: 'SHINE Program',
        className: 'GE-01',
        dueDate: '2026-06-20',
        totalSubmissions: 20,
        status: 'Active',
      },
      superAuth
    );
    assert.equal(createAssRes.status, 201);

    // Cleanup
    await api('DELETE', `/api/admin/assessments/${createAssRes.json.data.id}`, undefined, superAuth);
    await api(
      'PUT',
      '/api/superadmin/collections/catalogCategories',
      { data: origData },
      superAuth
    );
  });

  it('39. Fase 1 PRD: 4 Canonical Programs (SHINE/GLORY/TRIUMPH/EXCLUSIVE), Units, Assign Program, Teacher Proposal Approval, & Admin RBAC Guard', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const adminLogin = await api('POST', '/api/auth/login', {
      email: 'karin@ush.ac.id',
      password: 'password123',
    });
    assert.equal(adminLogin.status, 200);
    const adminAuth = { Authorization: `Bearer ${adminLogin.json.data.token}`, 'X-Enforce-RBAC': 'true' };

    // 1. Verify 4 canonical PRD programs exist
    const progRes = await api('GET', '/api/admin/programs', undefined, adminAuth);
    assert.equal(progRes.status, 200);
    const codes = new Set((progRes.json.data || []).map((p: any) => p.code));
    for (const required of ['SHINE', 'GLORY', 'TRIUMPH', 'EXCLUSIVE']) {
      assert.ok(codes.has(required), `Missing canonical program ${required}`);
    }

    // 2. Verify Institution Admin can create & delete assessment schedules for their own institution (201)
    const adminCreateAss = await api(
      'POST',
      '/api/admin/assessments',
      { title: 'Admin Inst Schedule', type: 'Quiz', program: 'SHINE Program', className: 'GE-01', dueDate: '2026-06-01' },
      adminAuth
    );
    assert.equal(adminCreateAss.status, 201);
    await api('DELETE', `/api/admin/assessments/${adminCreateAss.json.data.id}`, undefined, adminAuth);

    // 3. Superadmin creates a Unit & assigns SHINE program to Student
    const unitRes = await api(
      'POST',
      '/api/superadmin/units',
      {
        courseId: 1,
        unitNumber: 1,
        title: `Unit 1: SHINE Listening Foundations ${Date.now()}`,
        learningObjectives: 'Understand everyday spoken English conversations',
        skillFocus: 'Listening',
      },
      superAuth
    );
    assert.equal(unitRes.status, 201);
    const unitId = unitRes.json.data.id;

    const assignRes = await api(
      'POST',
      '/api/superadmin/student-programs',
      {
        studentEmail: `assign-test-${Date.now()}@student.ush.ac.id`,
        studentName: 'Assign Program Test Student',
        programCode: 'SHINE',
        programName: 'SHINE Program',
      },
      superAuth
    );
    assert.equal(assignRes.status, 201);
    const assignId = assignRes.json.data.id;

    // 4. Teacher submits proposal -> Superadmin approves -> Teacher sees Approved
    const propTitle = `Speaking Drill Proposal ${Date.now()}`;
    const propRes = await api(
      'POST',
      '/api/teacher/proposals',
      {
        title: propTitle,
        proposalType: 'Material',
        programCode: 'SHINE',
        description: 'Add interactive dialogue audio for Unit 1',
      },
      teacherAuth
    );
    assert.equal(propRes.status, 201);
    const propId = propRes.json.data.id;

    const reviewRes = await api(
      'PATCH',
      `/api/superadmin/proposals/${propId}`,
      { status: 'Approved', reviewNote: 'Great addition for SHINE Unit 1' },
      superAuth
    );
    assert.equal(reviewRes.status, 200);

    const teacherPropsRes = await api('GET', '/api/teacher/proposals', undefined, teacherAuth);
    assert.equal(teacherPropsRes.status, 200);
    const matchedProp = (teacherPropsRes.json.data || []).find((p: any) => String(p.id) === String(propId));
    assert.ok(matchedProp);
    assert.equal(matchedProp.status, 'Approved');

    // Cleanup
    await api('DELETE', `/api/superadmin/units/${unitId}`, undefined, superAuth);
    await api('DELETE', `/api/superadmin/student-programs/${assignId}`, undefined, superAuth);
    await pool.query('DELETE FROM teacher_proposals WHERE id = ?', [propId]);
  });

  it('40. Fase 2 PRD: Unit-Based Learning Content CMS (Watch & Explore, Gamified PPT+Quiz, Smartbook Multimodal) & Student Progress Persistence', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    // Remove stale rows from any previous failed test runs
    await pool.query(
      "DELETE FROM learning_contents WHERE title LIKE 'Video Greetings %' OR title LIKE 'Gamified PPT %' OR title LIKE 'Smartbook Multimodal %'"
    );

    const ts = Date.now();
    const ids: Array<string | number> = [];
    const tempProgressContentIds: number[] = [];

    try {
      const watchRes = await api(
        'POST',
        '/api/superadmin/learning-contents',
        {
          programCode: 'SHINE',
          unitNumber: 1,
          unitTitle: 'Unit 1: Greetings',
          contentType: 'watch_explore',
          title: `Video Greetings ${ts}`,
          videoUrl: 'https://example.com/greetings.mp4',
        },
        superAuth
      );
      assert.equal(watchRes.status, 201);
      ids.push(watchRes.json.data.id);

      const gamifiedRes = await api(
        'POST',
        '/api/superadmin/learning-contents',
        {
          programCode: 'SHINE',
          unitNumber: 1,
          unitTitle: 'Unit 1: Greetings',
          contentType: 'gamified',
          title: `Gamified PPT ${ts}`,
          pptUrl: 'https://example.com/unit1-slides.pptx',
          embeddedQuiz: [
            { question: 'Choose the polite greeting:', options: ['Good morning!', 'Go away!'], answerIndex: 0 },
          ],
        },
        superAuth
      );
      assert.equal(gamifiedRes.status, 201);
      ids.push(gamifiedRes.json.data.id);

      const smartRes = await api(
        'POST',
        '/api/superadmin/learning-contents',
        {
          programCode: 'GLORY',
          unitNumber: 2,
          unitTitle: 'Unit 2: Academic Reading',
          contentType: 'smartbook',
          title: `Smartbook Multimodal ${ts}`,
          bodyText: 'Internal multimodal Smartbook passage for Unit 2.',
          videoUrl: 'https://example.com/smartbook-u2.mp4',
          audioUrl: 'https://example.com/smartbook-u2.mp3',
          embeddedQuiz: [
            { question: 'What is the main idea?', options: ['Academic reading', 'Cooking'], answerIndex: 0 },
          ],
        },
        superAuth
      );
      assert.equal(smartRes.status, 201);
      ids.push(smartRes.json.data.id);

      // Student fetches LearnSpace -> sees all 3 unit contents
      const lsBefore = await api('GET', '/api/student/learnspace', undefined, studentAuth);
      assert.equal(lsBefore.status, 200);
      const unitContents: any[] = lsBefore.json.data.unitContents || [];
      for (const id of ids) {
        assert.ok(unitContents.some((c: any) => String(c.id) === String(id)), `Missing content ${id}`);
      }

      // Satisfy any earlier Unit 1 SHINE gamified prerequisites temporarily so this test stays self-contained
      const gamifiedId = Number(ids[1]);
      const [earlierItems]: any = await pool.query(
        `SELECT c.id
         FROM learning_contents c
         LEFT JOIN student_unit_content_progress p
           ON p.content_id = c.id AND p.student_email = 'rina@student.ush.ac.id' AND p.institution_id = c.institution_id
         WHERE c.institution_id = 1 AND c.status = 'Published' AND c.program_code = 'SHINE' AND c.content_type = 'gamified'
           AND c.unit_number = 1 AND c.id < ?
           AND p.id IS NULL`,
        [gamifiedId]
      );
      for (const item of earlierItems) {
        await pool.query(
          `INSERT INTO student_unit_content_progress (student_email, content_id, status, institution_id)
           VALUES ('rina@student.ush.ac.id', ?, 'completed', 1)`,
          [item.id]
        );
        tempProgressContentIds.push(Number(item.id));
      }

      // Student completes Gamified content with embedded quiz score 100
      const progRes = await api(
        'PUT',
        `/api/student/learnspace/content-progress/${ids[1]}`,
        { status: 'completed', quizScore: 100 },
        studentAuth
      );
      assert.equal(progRes.status, 200);

      const lsAfter = await api('GET', '/api/student/learnspace', undefined, studentAuth);
      const updatedGamified = (lsAfter.json.data.unitContents || []).find(
        (c: any) => String(c.id) === String(ids[1])
      );
      assert.equal(updatedGamified.progressStatus, 'completed');
      assert.equal(updatedGamified.quizScore, 100);
    } finally {
      if (tempProgressContentIds.length > 0) {
        await pool.query(
          "DELETE FROM student_unit_content_progress WHERE student_email = 'rina@student.ush.ac.id' AND institution_id = 1 AND content_id IN (?)",
          [tempProgressContentIds]
        );
      }
      if (ids[1]) {
        await pool.query(
          "DELETE FROM student_unit_content_progress WHERE student_email = 'rina@student.ush.ac.id' AND institution_id = 1 AND content_id = ?",
          [ids[1]]
        );
      }
      for (const id of ids) {
        await api('DELETE', `/api/superadmin/learning-contents/${id}`, undefined, superAuth);
      }
    }
  });

  it('41. Fase 3 PRD: Test Sections (Sequential/Flexible), 5-Type/6-Skill Questions, Auto-Save Draft, Submit Grading, & 6-Skill Progress', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    const secRes = await api(
      'POST',
      '/api/superadmin/exam-sections',
      {
        title: `Section 1: Core Competency ${Date.now()}`,
        sectionOrder: 1,
        navigationMode: 'sequential',
        programCode: 'SHINE',
      },
      superAuth
    );
    assert.equal(secRes.status, 201);
    const secId = secRes.json.data.id;

    const q1Res = await api(
      'POST',
      '/api/superadmin/exam-questions',
      {
        sectionId: Number(secId),
        questionOrder: 1,
        questionType: 'Multiple Choice',
        skillCategory: 'Grammar',
        difficulty: 'Intermediate',
        weight: 50,
        prompt: 'She ___ to campus every morning.',
        options: ['go', 'goes', 'going'],
        correctAnswer: 'goes',
      },
      superAuth
    );
    assert.equal(q1Res.status, 201);
    const q1Id = q1Res.json.data.id;

    const q2Res = await api(
      'POST',
      '/api/superadmin/exam-questions',
      {
        sectionId: Number(secId),
        questionOrder: 2,
        questionType: 'Fill in the Blank',
        skillCategory: 'Vocabulary',
        difficulty: 'Beginner',
        weight: 50,
        prompt: 'The opposite of "difficult" is ___.',
        correctAnswer: 'easy',
      },
      superAuth
    );
    assert.equal(q2Res.status, 201);
    const q2Id = q2Res.json.data.id;

    const examsRes = await api('GET', '/api/student/exams', undefined, studentAuth);
    assert.equal(examsRes.status, 200);
    const targetSec = (examsRes.json.data || []).find((s: any) => String(s.id) === String(secId));
    assert.ok(targetSec);
    assert.equal(targetSec.questions.length, 2);
    assert.equal(targetSec.questions[0].correctAnswer, undefined);

    const draftRes = await api(
      'PUT',
      `/api/student/exams/${secId}/draft`,
      { answers: { [q1Id]: 'goes' } },
      studentAuth
    );
    assert.equal(draftRes.status, 200);

    const submitRes = await api(
      'POST',
      `/api/student/exams/${secId}/submit`,
      { answers: { [q1Id]: 'goes', [q2Id]: 'Easy' } },
      studentAuth
    );
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.json.data.totalScore, 100);
    assert.equal(submitRes.json.data.skillBreakdown.Grammar.earned, 50);
    assert.equal(submitRes.json.data.skillBreakdown.Vocabulary.earned, 50);

    const skillRes = await api('GET', '/api/student/skill-progress', undefined, studentAuth);
    assert.equal(skillRes.status, 200);
    assert.equal(skillRes.json.data.length, 6);
    const grammarRow = skillRes.json.data.find((s: any) => s.skill === 'Grammar');
    assert.ok(grammarRow && grammarRow.percentage === 100);

    // Cleanup
    await api('DELETE', `/api/superadmin/exam-sections/${secId}`, undefined, superAuth);
  });

  it('42. Fase 4 PRD: Teacher Student Groups, Dual/Group Submission (Direct Answer), & Human-in-the-Loop AI Feedback Approval', async () => {
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    // 1. Teacher creates a Student Group
    const grpRes = await api(
      'POST',
      '/api/teacher/groups',
      {
        classCode: 'TOEFL-01',
        groupName: `Group Alpha ${Date.now()}`,
        members: [
          { name: 'Rina Wijaya', email: 'rina@student.ush.ac.id' },
          { name: 'Alya Rahmawati', email: 'alya@student.ush.ac.id' },
        ],
      },
      teacherAuth
    );
    assert.equal(grpRes.status, 201);
    const groupId = Number(grpRes.json.data.id);
    const groupName = grpRes.json.data.groupName;

    // 2. Student submits Group Assignment using Direct Answer method
    const subRes = await api(
      'POST',
      '/api/student/submissions',
      {
        taskTitle: `Group Presentation Essay ${Date.now()}`,
        classCode: 'TOEFL-01',
        taskType: 'Group Assignment',
        directAnswer: 'Our group researched campus digital literacy and observed strong student engagement.',
        groupId,
        groupName,
      },
      studentAuth
    );
    assert.equal(subRes.status, 201);
    const subId = subRes.json.data.id;

    // 3. Teacher generates AI Draft Feedback (status: ai_draft — must NOT leak to student)
    const aiRes = await api('POST', `/api/teacher/submissions/${subId}/ai-draft`, undefined, teacherAuth);
    assert.equal(aiRes.status, 200);
    assert.equal(aiRes.json.data.aiFeedbackStatus, 'ai_draft');
    assert.ok(String(aiRes.json.data.aiFeedbackDraft).length > 20);

    const stdBefore = await api('GET', '/api/student/submissions', undefined, studentAuth);
    const stdSubBefore = (stdBefore.json.data || []).find((s: any) => String(s.id) === String(subId));
    assert.ok(stdSubBefore);
    assert.equal(stdSubBefore.aiFeedbackDraft, undefined);
    assert.equal(stdSubBefore.groupName, groupName);

    // 4. Teacher reviews, edits, & approves feedback via grade endpoint
    const gradeRes = await api(
      'PUT',
      `/api/teacher/submissions/${subId}/grade`,
      {
        score: 94,
        notes: `${aiRes.json.data.aiFeedbackDraft}\n[Approved by Dr. Maya Lin]`,
        status: 'Graded',
      },
      teacherAuth
    );
    assert.equal(gradeRes.status, 200);
    assert.equal(gradeRes.json.data.aiFeedbackStatus, 'approved');

    // Cleanup
    await api('DELETE', `/api/teacher/groups/${groupId}`, undefined, teacherAuth);
    await pool.query('DELETE FROM student_submissions WHERE id = ?', [subId]);
  });

  it('43. Superadmin Quiz Settings (Time Limit, Max Attempts, Passing Score, Shuffle, Review Policy, Status) control Student Exam behavior', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    // 1. Create Draft section -> must NOT appear in Student exams
    const secRes = await api(
      'POST',
      '/api/superadmin/exam-sections',
      {
        title: `Configured Quiz ${Date.now()}`,
        programCode: 'SHINE',
        timeLimitMinutes: 20,
        maxAttempts: 1,
        passingScore: 80,
        shuffleQuestions: true,
        shuffleOptions: true,
        reviewPolicy: 'score_only',
        status: 'Draft',
      },
      superAuth
    );
    assert.equal(secRes.status, 201);
    const secId = secRes.json.data.id;

    const studentDraftCheck = await api('GET', '/api/student/exams', undefined, studentAuth);
    assert.ok(!(studentDraftCheck.json.data || []).some((s: any) => String(s.id) === String(secId)));

    // 2. Superadmin publishes section & updates settings
    const patchRes = await api(
      'PATCH',
      `/api/superadmin/exam-sections/${secId}/settings`,
      { status: 'Published', maxAttempts: 1, passingScore: 80, reviewPolicy: 'full_review' },
      superAuth
    );
    assert.equal(patchRes.status, 200);

    const qRes = await api(
      'POST',
      '/api/superadmin/exam-questions',
      {
        sectionId: Number(secId),
        questionType: 'Multiple Choice',
        skillCategory: 'Grammar',
        weight: 100,
        prompt: 'They ___ studying now.',
        options: ['is', 'are'],
        correctAnswer: 'are',
      },
      superAuth
    );
    assert.equal(qRes.status, 201);
    const qId = qRes.json.data.id;

    // 3. Student sees published section with settings, submits once (passes), second submit blocked by maxAttempts=1 (403)
    const studentPubCheck = await api('GET', '/api/student/exams', undefined, studentAuth);
    const pubSec = (studentPubCheck.json.data || []).find((s: any) => String(s.id) === String(secId));
    assert.ok(pubSec);
    assert.equal(pubSec.timeLimitMinutes, 20);
    assert.equal(pubSec.passingScore, 80);
    assert.equal(pubSec.shuffleQuestions, true);

    const sub1 = await api('POST', `/api/student/exams/${secId}/submit`, { answers: { [qId]: 'are' } }, studentAuth);
    assert.equal(sub1.status, 200);
    assert.equal(sub1.json.data.passed, true);
    assert.equal(sub1.json.data.attemptsUsed, 1);
    assert.equal(sub1.json.data.answerKey[qId], 'are');

    const sub2 = await api('POST', `/api/student/exams/${secId}/submit`, { answers: { [qId]: 'are' } }, studentAuth);
    assert.equal(sub2.status, 403);

    // Cleanup
    await api('DELETE', `/api/superadmin/exam-sections/${secId}`, undefined, superAuth);
  });

  it('Security & Assessment Integrity Hardening: reset-password isolation, quiz anti-forgery, startExam timer & subjective needs_grading', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}` };
    const adminLogin = await api('POST', '/api/auth/login', {
      email: 'karin@ush.ac.id',
      password: 'password123',
    });
    assert.equal(adminLogin.status, 200);
    const adminAuth = { Authorization: `Bearer ${adminLogin.json.data.token}` };
    const studentAuth = { Authorization: `Bearer ${studentToken}` };

    // 1. Institution admin MUST be blocked (403) from resetting a superadmin password
    const resetSuper = await api(
      'POST',
      '/api/admin/learners/reset-password',
      { email: 'superadmin@elingway.id', newPassword: 'hackedpassword123' },
      adminAuth
    );
    assert.equal(resetSuper.status, 403);

    // 2. Quiz endpoint MUST ignore client-supplied score forgery
    const quizForged = await api(
      'PUT',
      '/api/student/quiz/unit3-vocab',
      { selectedOption: 'A', currentQuestion: 1, score: 100, attemptsUsed: 1 },
      studentAuth
    );
    assert.equal(quizForged.status, 200);
    assert.equal(quizForged.json.data.score, 70);

    // 3. Create published exam section with 1 objective + 1 subjective question and maxAttempts=2
    const secRes = await api(
      'POST',
      '/api/superadmin/exam-sections',
      {
        title: 'Hybrid Grading Integrity Test',
        sectionOrder: 98,
        navigationMode: 'flexible',
        programCode: 'SHINE',
        timeLimitMinutes: 15,
        maxAttempts: 2,
        passingScore: 70,
        shuffleQuestions: true,
        shuffleOptions: true,
        reviewPolicy: 'full_review',
        status: 'Published',
      },
      superAuth
    );
    assert.equal(secRes.status, 201);
    const secId = secRes.json.data.id;

    const qObjRes = await api(
      'POST',
      '/api/superadmin/exam-questions',
      {
        sectionId: Number(secId),
        questionType: 'Multiple Choice',
        skillCategory: 'Grammar',
        weight: 50,
        prompt: 'She ___ to campus every day.',
        options: ['go', 'goes'],
        correctAnswer: 'goes',
      },
      superAuth
    );
    const qSubjRes = await api(
      'POST',
      '/api/superadmin/exam-questions',
      {
        sectionId: Number(secId),
        questionType: 'Individual Assignment',
        skillCategory: 'Writing',
        weight: 50,
        prompt: 'Write a short paragraph about your campus.',
        options: [],
        correctAnswer: '',
      },
      superAuth
    );
    assert.equal(qObjRes.status, 201);
    assert.equal(qSubjRes.status, 201);
    const qObjId = qObjRes.json.data.id;
    const qSubjId = qSubjRes.json.data.id;

    // 4. Start attempt sets server-side startedAt, expiresAt, and randomSeed
    const startRes = await api('POST', `/api/student/exams/${secId}/start`, undefined, studentAuth);
    assert.equal(startRes.status, 200);
    assert.ok(startRes.json.data.startedAt);
    assert.ok(startRes.json.data.expiresAt);
    assert.ok(Number(startRes.json.data.randomSeed) > 0);

    // 5. Submit with subjective answer: MUST become needs_grading (NOT auto-100%) and NOT leak answerKey on attempt 1 of 2
    const submitRes = await api(
      'POST',
      `/api/student/exams/${secId}/submit`,
      { answers: { [qObjId]: 'go', [qSubjId]: 'a' } },
      studentAuth
    );
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.json.data.status, 'needs_grading');
    assert.equal(submitRes.json.data.hasSubjective, true);
    assert.equal(submitRes.json.data.totalScore, 0);
    assert.equal(submitRes.json.data.answerKey, undefined);

    // 6. AI chat accepts assessment & masterfeedback context modules
    const aiRes = await api(
      'POST',
      '/api/student/ai-chat',
      { message: 'Help me review grammar.', contextModule: 'assessment' },
      studentAuth
    );
    assert.equal(aiRes.status, 201);

    // Cleanup
    await pool.query("DELETE FROM student_submissions WHERE task_title LIKE 'Hybrid Grading Integrity Test%'");
    await api('DELETE', `/api/superadmin/exam-sections/${secId}`, undefined, superAuth);
  });

  it('Opsi C Dynamic Data Flow: Admin assessment workspace, filtered SMF live metrics, and zero-fallback student SMF surveys', async () => {
    await clearServerRateLimits();

    // 1. Login as Institution Admin and verify GET /api/admin/assessments/workspace
    const adminLogin = await api('POST', '/api/auth/login', {
      email: 'karin@ush.ac.id',
      password: 'password123',
    });
    assert.equal(adminLogin.status, 200);
    const adminAuth = { Authorization: `Bearer ${adminLogin.json.data.token}` };

    const wsRes = await api('GET', '/api/admin/assessments/workspace', undefined, adminAuth);
    assert.equal(wsRes.status, 200);
    assert.equal(wsRes.json.success, true);
    assert.ok(Array.isArray(wsRes.json.data.questionBank));
    assert.ok(Array.isArray(wsRes.json.data.recentSubmissions));
    assert.ok(Array.isArray(wsRes.json.data.rubrics));
    assert.ok(Array.isArray(wsRes.json.data.scoreTrend));

    // 2. Verify GET /api/admin/smf/live accepts program & period query filters
    const smfFilteredRes = await api(
      'GET',
      '/api/admin/smf/live?program=SHINE&period=90d',
      undefined,
      adminAuth
    );
    assert.equal(smfFilteredRes.status, 200);
    assert.equal(smfFilteredRes.json.success, true);
    assert.ok(smfFilteredRes.json.data.moelas);
    assert.ok(smfFilteredRes.json.data.fuspoel);
    assert.ok(smfFilteredRes.json.data.oselOse);
    assert.ok(Array.isArray(smfFilteredRes.json.data.atRiskLearners));

    // 3. Fresh student with zero survey/quiz/exam/submission rows gets real 0s (no 84/80/86/82 fallbacks)
    const freshEmail = `fresh_opsic_${Date.now()}@ush.ac.id`;
    const hash = await bcrypt.hash('password123', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'student', 1, 1)`,
      ['Fresh Opsi C Student', freshEmail, hash]
    );
    const freshUserId = Number(ins.insertId);
    try {
      const freshToken = jwt.sign(
        {
          id: freshUserId,
          name: 'Fresh Opsi C Student',
          email: freshEmail,
          role: 'student',
          institutionId: 1,
          tokenVersion: 1,
        },
        env.JWT_SECRET,
        { expiresIn: '15m' }
      );
      const freshSmfRes = await api('GET', '/api/student/smf-surveys', undefined, {
        Authorization: `Bearer ${freshToken}`,
      });
      assert.equal(freshSmfRes.status, 200);
      assert.equal(freshSmfRes.json.data.personalMoelas.quizAvg, 0);
      assert.equal(freshSmfRes.json.data.personalMoelas.testAvg, 0);
      assert.equal(freshSmfRes.json.data.personalMoelas.assignmentAvg, 0);
      assert.equal(freshSmfRes.json.data.personalMoelas.overallPct, 0);
      assert.equal(freshSmfRes.json.data.personalMoelas.overall5Scale, 0);
      assert.deepEqual(freshSmfRes.json.data.surveys, []);
    } finally {
      await pool.query('DELETE FROM users WHERE id = ?', [freshUserId]);
    }
  });

  it('Multi-Tenant Superadmin Directory: campus user summary, paginated drill-down, and strict tenant isolation', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}` };

    const summaryRes = await api('GET', '/api/superadmin/tenants/users-summary', undefined, superAuth);
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.json.success, true);
    assert.ok(Array.isArray(summaryRes.json.data.tenants));
    assert.ok(summaryRes.json.data.totals.campuses >= 1);

    const campus1Res = await api(
      'GET',
      '/api/superadmin/tenants/1/users?role=Learner&page=1&limit=10',
      undefined,
      superAuth
    );
    assert.equal(campus1Res.status, 200);
    assert.equal(campus1Res.json.success, true);
    assert.ok(Array.isArray(campus1Res.json.data.users));
    assert.equal(campus1Res.json.data.meta.page, 1);

    // Cross-tenant isolation: student created in institution_id = 2 appears in /tenants/2/users and NOT in /tenants/1/users
    const tenant2Email = `tenant2_student_${Date.now()}@smak.sch.id`;
    const hash = await bcrypt.hash('password123', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'student', 2, 1)`,
      ['Tenant 2 Learner', tenant2Email, hash]
    );
    const tenant2UserId = Number(ins.insertId);
    try {
      const t2Res = await api(
        'GET',
        `/api/superadmin/tenants/2/users?search=${encodeURIComponent(tenant2Email)}`,
        undefined,
        superAuth
      );
      assert.equal(t2Res.status, 200);
      assert.ok(t2Res.json.data.users.some((u: any) => u.email === tenant2Email));

      const t1SearchRes = await api(
        'GET',
        `/api/superadmin/tenants/1/users?search=${encodeURIComponent(tenant2Email)}`,
        undefined,
        superAuth
      );
      assert.equal(t1SearchRes.status, 200);
      assert.equal(
        t1SearchRes.json.data.users.some((u: any) => u.email === tenant2Email),
        false
      );
    } finally {
      await pool.query('DELETE FROM users WHERE id = ?', [tenant2UserId]);
    }
  });

  it('Tutors Auto-Sync: tutor accounts in users automatically populate GET /api/admin/tutors across campuses for Superadmin', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}` };
    const syncTutorEmail = `autosync_tutor_${Date.now()}@smak.sch.id`;
    const hash = await bcrypt.hash('password123', 10);
    const [ins]: any = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
       VALUES (?, ?, ?, 'tutor', 2, 1)`,
      ['AutoSync Tutor Inst 2', syncTutorEmail, hash]
    );
    const syncTutorUserId = Number(ins.insertId);
    try {
      const listRes = await api('GET', '/api/admin/tutors', undefined, superAuth);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.json.success, true);
      const matched = listRes.json.data.find((t: any) => t.email === syncTutorEmail);
      assert.ok(matched, 'Synced tutor from users must appear in GET /api/admin/tutors');
      assert.equal(Number(matched.institutionId), 2);
      assert.ok(matched.institutionName);

      // Update status to Inactive and confirm two-way sync to users.is_active = 0
      const patchRes = await api(
        'PATCH',
        `/api/admin/tutors/${matched.id}/status`,
        { status: 'Inactive' },
        superAuth
      );
      assert.equal(patchRes.status, 200);
      const [uRows]: any = await pool.query('SELECT is_active FROM users WHERE id = ?', [syncTutorUserId]);
      assert.equal(Number(uRows[0]?.is_active), 0);
    } finally {
      await pool.query('DELETE FROM tutors WHERE LOWER(email) = LOWER(?)', [syncTutorEmail]);
      await pool.query('DELETE FROM users WHERE id = ?', [syncTutorUserId]);
    }
  });

  it('Singleton Super Admin Guard & Live Health Metrics: rejects creating extra System Admin and returns courses/roleBreakdown', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}` };

    const createDupSuper = await api(
      'POST',
      '/api/superadmin/users',
      {
        name: 'Extra Superadmin Attempt',
        email: `extra_super_${Date.now()}@elingway.id`,
        password: 'StrongPassword123!',
        role: 'System Admin',
        institutionId: 1,
      },
      superAuth
    );
    assert.equal(createDupSuper.status, 403);

    const metricsRes = await api('GET', '/api/superadmin/health-metrics', undefined, superAuth);
    assert.equal(metricsRes.status, 200);
    assert.equal(metricsRes.json.success, true);
    assert.equal(typeof metricsRes.json.data.tables.courses, 'number');
    assert.equal(typeof metricsRes.json.data.roleBreakdown.total, 'number');
    assert.ok(Array.isArray(metricsRes.json.data.activitySeries));
  });

  it('49. Bulk Assign Guards: rejects missing DB class, same class, inactive learner, completed class, capacity overflow, and syncs enrolled count', async () => {
    const adminAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const srcClsName = `Guard Src Class ${ts}`;
    const dstClsName = `Guard Dst Class ${ts}`;
    const doneClsName = `Guard Completed Class ${ts}`;

    const createdClassIds: Array<string | number> = [];
    const createdLearnerIds: Array<string | number> = [];

    try {
      // Create source, destination (capacity 1), and completed classes
      const srcCls = await api(
        'POST',
        '/api/admin/classes',
        {
          name: srcClsName,
          program: 'SHINE Program',
          tutor: 'Dr. Maya Lin, M.Hum.',
          scheduleDay: 'Senin',
          scheduleTime: '09:00 - 10:30',
          mode: 'Online',
          capacity: 10,
        },
        adminAuth
      );
      assert.equal(srcCls.status, 201);
      createdClassIds.push(srcCls.json.data.id);

      const dstCls = await api(
        'POST',
        '/api/admin/classes',
        {
          name: dstClsName,
          program: 'GLORY Program',
          tutor: 'Dr. Maya Lin, M.Hum.',
          scheduleDay: 'Selasa',
          scheduleTime: '10:00 - 11:30',
          mode: 'Online',
          capacity: 1,
        },
        adminAuth
      );
      assert.equal(dstCls.status, 201);
      const dstClsId = dstCls.json.data.id;
      createdClassIds.push(dstClsId);

      const doneCls = await api(
        'POST',
        '/api/admin/classes',
        {
          name: doneClsName,
          program: 'SHINE Program',
          tutor: 'Dr. Maya Lin, M.Hum.',
          scheduleDay: 'Rabu',
          scheduleTime: '13:00 - 14:30',
          mode: 'Online',
          capacity: 10,
        },
        adminAuth
      );
      assert.equal(doneCls.status, 201);
      const doneClsId = doneCls.json.data.id;
      createdClassIds.push(doneClsId);
      const markDone = await api(
        'PATCH',
        `/api/admin/classes/${doneClsId}/status`,
        { status: 'Completed' },
        adminAuth
      );
      assert.equal(markDone.status, 200);

      // Create 2 active learners in source class + 1 inactive learner
      const l1 = await api(
        'POST',
        '/api/admin/learners',
        {
          learnerId: `GRD-1-${String(ts).slice(-5)}`,
          name: 'Guard Active One',
          email: `guard1-${ts}@student.ush.ac.id`,
          program: 'SHINE Program',
          className: srcClsName,
          status: 'Active',
        },
        adminAuth
      );
      assert.equal(l1.status, 201);
      const l1Id = l1.json.data.id;
      createdLearnerIds.push(l1Id);

      const l2 = await api(
        'POST',
        '/api/admin/learners',
        {
          learnerId: `GRD-2-${String(ts).slice(-5)}`,
          name: 'Guard Active Two',
          email: `guard2-${ts}@student.ush.ac.id`,
          program: 'SHINE Program',
          className: srcClsName,
          status: 'Active',
        },
        adminAuth
      );
      assert.equal(l2.status, 201);
      const l2Id = l2.json.data.id;
      createdLearnerIds.push(l2Id);

      const lInactive = await api(
        'POST',
        '/api/admin/learners',
        {
          learnerId: `GRD-IN-${String(ts).slice(-5)}`,
          name: 'Guard Inactive Learner',
          email: `guardin-${ts}@student.ush.ac.id`,
          program: 'SHINE Program',
          className: srcClsName,
          status: 'Inactive',
        },
        adminAuth
      );
      assert.equal(lInactive.status, 201);
      const lInactiveId = lInactive.json.data.id;
      createdLearnerIds.push(lInactiveId);

      // Guard 1: nonexistent DB class -> 404
      const ghostRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [l1Id], targetClass: `NonExistent DB Class ${ts}` },
        adminAuth
      );
      assert.equal(ghostRes.status, 404);

      // Guard 2: same class (case-insensitive) -> 409
      const sameRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [l1Id], targetClass: srcClsName.toLowerCase() },
        adminAuth
      );
      assert.equal(sameRes.status, 409);

      // Guard 3: inactive learner -> 400
      const inactiveRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [lInactiveId], targetClass: dstClsName },
        adminAuth
      );
      assert.equal(inactiveRes.status, 400);

      // Guard 4: completed class -> 400
      const doneRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [l1Id], targetClass: doneClsName },
        adminAuth
      );
      assert.equal(doneRes.status, 400);

      // Guard 5: capacity overflow (2 learners into capacity-1 class) -> 409
      const overflowRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [l1Id, l2Id], targetClass: dstClsName },
        adminAuth
      );
      assert.equal(overflowRes.status, 409);

      // Guard 6: valid assignment of 1 active learner -> 200, syncs program, class_id & enrolled
      const okRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [l1Id], targetClass: dstClsName },
        adminAuth
      );
      assert.equal(okRes.status, 200);
      assert.equal(okRes.json.data.assignedCount, 1);
      assert.equal(String(okRes.json.data.targetClassId), String(dstClsId));
      assert.equal(okRes.json.data.targetClass, dstClsName);
      assert.equal(okRes.json.data.targetProgram, 'GLORY Program');
      assert.equal(okRes.json.data.enrolled, 1);

      const [l1DbRows]: any = await pool.query(
        'SELECT class_id, class_name, program FROM learners WHERE id = ? LIMIT 1',
        [l1Id]
      );
      assert.equal(Number(l1DbRows[0]?.class_id), Number(dstClsId));
      assert.equal(l1DbRows[0]?.class_name, dstClsName);

      // Single master table check: creating via /api/admin/institution-classes writes directly to `classes`
      const unifiedInstName = `Unified Master Class ${ts}`;
      const instClsRes = await api(
        'POST',
        '/api/admin/institution-classes',
        { name: unifiedInstName, program: 'SHINE Program', description: 'Master check' },
        adminAuth
      );
      assert.equal(instClsRes.status, 201);
      const unifiedId = instClsRes.json.data.id;
      createdClassIds.push(unifiedId);

      const allClassesRes = await api('GET', '/api/admin/classes', undefined, adminAuth);
      assert.equal(allClassesRes.status, 200);
      assert.ok(allClassesRes.json.data.some((c: any) => c.name === unifiedInstName));

      // Second learner now blocked because destination capacity (1/1) is full -> 409
      const fullRes = await api(
        'POST',
        '/api/admin/learners/bulk-assign',
        { learnerIds: [l2Id], targetClass: dstClsName },
        adminAuth
      );
      assert.equal(fullRes.status, 409);
    } finally {
      for (const lid of createdLearnerIds) {
        await api('DELETE', `/api/admin/learners/${lid}`, undefined, adminAuth);
      }
      for (const cid of createdClassIds) {
        await api('DELETE', `/api/admin/classes/${cid}`, undefined, adminAuth);
      }
    }
  });

  it('50. Learners Roster: auto-syncs student users, exposes real live metrics, syncs status/delete 2-way, and scopes Superadmin by institutionId', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const email1 = `roster-sync-inst1-${ts}@student.ush.ac.id`;
    const email2 = `roster-sync-inst2-${ts}@campus2.ac.id`;
    const createdUserIds: number[] = [];

    try {
      const hash = await bcrypt.hash('SyncRosterPass123!', 10);
      const [u1]: any = await pool.query(
        `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
         VALUES (?, ?, ?, 'student', 1, 1)`,
        ['Roster Sync Inst1', email1, hash]
      );
      const userId1 = Number(u1.insertId);
      createdUserIds.push(userId1);

      const [u2]: any = await pool.query(
        `INSERT INTO users (name, email, password_hash, role, institution_id, is_active)
         VALUES (?, ?, ?, 'student', 2, 1)`,
        ['Roster Sync Inst2', email2, hash]
      );
      const userId2 = Number(u2.insertId);
      createdUserIds.push(userId2);

      // 1. All-campus Superadmin GET triggers auto-sync from users -> learners and exposes live metrics
      const allRes = await api(
        'GET',
        `/api/admin/learners?limit=50&search=${encodeURIComponent(`roster-sync-inst`)}`,
        undefined,
        superAuth
      );
      assert.equal(allRes.status, 200);
      assert.equal(allRes.json.success, true);
      assert.ok(Array.isArray(allRes.json.meta?.campuses));

      const synced1 = allRes.json.data.find(
        (l: any) => String(l.email).toLowerCase() === email1
      );
      const synced2 = allRes.json.data.find(
        (l: any) => String(l.email).toLowerCase() === email2
      );
      assert.ok(synced1, 'Student user in campus 1 should auto-sync into learners roster');
      assert.ok(synced2, 'Student user in campus 2 should auto-sync into learners roster');

      assert.equal(Number(synced1.institutionId), 1);
      assert.equal(Number(synced2.institutionId), 2);
      assert.equal(synced1.status, 'Active');
      assert.equal(synced1.completedUnits, 0);
      assert.equal(synced1.totalUnits, 0);
      assert.equal(synced1.engagementScore, 0);
      assert.equal(synced1.hasActivityData, false);
      assert.equal(synced1.lastActive, 'Never logged in');

      // 2. Superadmin campus filter (?institutionId=2) strictly scopes learners to campus 2
      const scopedRes = await api(
        'GET',
        `/api/admin/learners?limit=50&institutionId=2&search=${encodeURIComponent(`roster-sync-inst`)}`,
        undefined,
        superAuth
      );
      assert.equal(scopedRes.status, 200);
      assert.ok(scopedRes.json.data.every((l: any) => Number(l.institutionId) === 2));
      assert.ok(scopedRes.json.data.some((l: any) => String(l.email).toLowerCase() === email2));
      assert.ok(!scopedRes.json.data.some((l: any) => String(l.email).toLowerCase() === email1));

      // 3. Updating learner status to Inactive syncs 2-way to users.is_active = 0
      const deactivateRes = await api(
        'PUT',
        `/api/admin/learners/${synced1.id}`,
        { status: 'Inactive' },
        superAuth
      );
      assert.equal(deactivateRes.status, 200);
      const [u1After]: any = await pool.query('SELECT is_active FROM users WHERE id = ? LIMIT 1', [
        userId1,
      ]);
      assert.equal(Number(u1After[0]?.is_active), 0);

      // 4. Deleting a learner deactivates matching student user so auto-sync never resurrects it
      const deleteRes = await api(
        'DELETE',
        `/api/admin/learners/${synced2.id}`,
        undefined,
        superAuth
      );
      assert.equal(deleteRes.status, 200);
      const [u2After]: any = await pool.query('SELECT is_active FROM users WHERE id = ? LIMIT 1', [
        userId2,
      ]);
      assert.equal(Number(u2After[0]?.is_active), 0);

      const postDeleteRes = await api(
        'GET',
        `/api/admin/learners?limit=50&institutionId=2&search=${encodeURIComponent(email2)}`,
        undefined,
        superAuth
      );
      assert.equal(postDeleteRes.status, 200);
      assert.equal(postDeleteRes.json.data.length, 0);
    } finally {
      await pool.query('DELETE FROM learners WHERE LOWER(email) IN (?, ?)', [email1, email2]);
      await pool.query('DELETE FROM teacher_students WHERE LOWER(email) IN (?, ?)', [
        email1,
        email2,
      ]);
      if (createdUserIds.length > 0) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [createdUserIds]);
        await pool.query('DELETE FROM users WHERE id IN (?)', [createdUserIds]);
      }
    }
  });

  it('51. Learners Wave 1: createLearner provisions users account with random tempPassword, blocks duplicates, sets attendance=0, and scopes reset-password & all-campus classes', async () => {
    await clearServerRateLimits();
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const email = `wave1-inst2-${ts}@campus2.ac.id`;

    try {
      // 1. Create learner in Campus 2 without client learnerId
      const createRes = await api(
        'POST',
        '/api/admin/learners?institutionId=2',
        {
          name: 'Wave One Campus Two',
          email,
          program: 'SHINE Program',
          className: 'Unassigned',
          status: 'Active',
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      assert.equal(createRes.json.success, true);
      const created = createRes.json.data;
      assert.ok(String(created.learnerId).startsWith('STD-2-'));
      assert.equal(typeof created.tempPassword, 'string');
      assert.ok(created.tempPassword.length >= 10);
      assert.notEqual(created.tempPassword, 'student123');

      // Verify DB rows: attendance = 0 & users account created in Campus 2
      const [learnerRows]: any = await pool.query(
        'SELECT attendance, COALESCE(institution_id, 1) AS institution_id FROM learners WHERE LOWER(email) = ? LIMIT 1',
        [email]
      );
      assert.equal(learnerRows.length, 1);
      assert.equal(Number(learnerRows[0].attendance), 0);
      assert.equal(Number(learnerRows[0].institution_id), 2);

      const [userRows]: any = await pool.query(
        'SELECT id, role, COALESCE(institution_id, 1) AS institution_id, is_active FROM users WHERE LOWER(email) = ? LIMIT 1',
        [email]
      );
      assert.equal(userRows.length, 1);
      assert.equal(userRows[0].role, 'student');
      assert.equal(Number(userRows[0].institution_id), 2);
      assert.equal(Number(userRows[0].is_active), 1);

      // Newly created student can immediately sign in with generated tempPassword
      const firstLogin = await api('POST', '/api/auth/login', {
        email,
        password: created.tempPassword,
      });
      assert.equal(firstLogin.status, 200);
      assert.ok(firstLogin.json.data?.token);

      // 2. Duplicate email in same campus -> 409 Conflict
      const dupSameCampus = await api(
        'POST',
        '/api/admin/learners?institutionId=2',
        {
          name: 'Wave One Duplicate',
          email,
          program: 'SHINE Program',
          className: 'Unassigned',
        },
        superAuth
      );
      assert.equal(dupSameCampus.status, 409);

      // 3. Same email in another campus -> 409 Conflict (protects globally unique users.email)
      const dupOtherCampus = await api(
        'POST',
        '/api/admin/learners?institutionId=1',
        {
          name: 'Wave One Cross Campus',
          email,
          program: 'SHINE Program',
          className: 'Unassigned',
        },
        superAuth
      );
      assert.equal(dupOtherCampus.status, 409);

      // 4. Superadmin all-campus classes endpoint returns institutionId on every class
      const allClsRes = await api('GET', '/api/admin/classes?scope=all', undefined, superAuth);
      assert.equal(allClsRes.status, 200);
      assert.ok(Array.isArray(allClsRes.json.data));
      assert.ok(allClsRes.json.data.every((c: any) => typeof c.institutionId === 'number'));

      // 5. Superadmin reset-password auto-resolves Campus 2 and applies system default password (elingway123)
      const resetRes = await api(
        'POST',
        '/api/admin/learners/reset-password',
        { email, name: 'Wave One Campus Two' },
        superAuth
      );
      assert.equal(resetRes.status, 200);
      assert.equal(Number(resetRes.json.data?.institutionId), 2);
      const nextTempPassword = String(resetRes.json.data?.tempPassword || '');
      assert.equal(nextTempPassword, 'elingway123');
      assert.notEqual(nextTempPassword, created.tempPassword);

      // Old password rejected, new password accepted
      const oldLogin = await api('POST', '/api/auth/login', {
        email,
        password: created.tempPassword,
      });
      assert.equal(oldLogin.status, 401);

      const newLogin = await api('POST', '/api/auth/login', {
        email,
        password: nextTempPassword,
      });
      assert.equal(newLogin.status, 200);
      assert.ok(newLogin.json.data?.token);

      // Guard: resetting a non-student (superadmin) account via learner endpoint -> 403
      const nonStudentReset = await api(
        'POST',
        '/api/admin/learners/reset-password',
        { email: 'superadmin@elingway.id' },
        superAuth
      );
      assert.equal(nonStudentReset.status, 403);
    } finally {
      await pool.query('DELETE FROM program_payments WHERE LOWER(student_email) = ?', [email]);
      await pool.query('DELETE FROM learners WHERE LOWER(email) = ?', [email]);
      await pool.query('DELETE FROM teacher_students WHERE LOWER(email) = ?', [email]);
      const [uCleanup]: any = await pool.query('SELECT id FROM users WHERE LOWER(email) = ?', [
        email,
      ]);
      for (const row of uCleanup) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [row.id]);
        await pool.query('DELETE FROM users WHERE id = ?', [row.id]);
      }
    }
  });

  it('52. Learners Wave 2: updateLearner syncs learners/users/teacher_students/classes/payments, blocks email/ID conflicts, and GET returns live DB summary meta', async () => {
    await clearServerRateLimits();
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const clsAName = `Wave2 Class A ${ts}`;
    const clsBName = `Wave2 Class B ${ts}`;
    const emailA = `wave2-a-${ts}@student.ush.ac.id`;
    const emailB = `wave2-b-${ts}@student.ush.ac.id`;
    const editedEmailA = `wave2-a-edited-${ts}@student.ush.ac.id`;
    const editedCodeA = `STD-W2-${String(ts).slice(-6)}`;
    const createdClassIds: Array<string | number> = [];

    try {
      const cA = await api(
        'POST',
        '/api/admin/classes?institutionId=1',
        {
          name: clsAName,
          program: 'SHINE Program',
          tutor: 'Dr. Maya Lin, M.Hum.',
          scheduleDay: 'Senin',
          scheduleTime: '09:00 - 10:30',
          mode: 'Online',
          capacity: 15,
        },
        superAuth
      );
      assert.equal(cA.status, 201);
      createdClassIds.push(cA.json.data.id);

      const cB = await api(
        'POST',
        '/api/admin/classes?institutionId=1',
        {
          name: clsBName,
          program: 'GLORY Program',
          tutor: 'Dr. Maya Lin, M.Hum.',
          scheduleDay: 'Selasa',
          scheduleTime: '10:00 - 11:30',
          mode: 'Online',
          capacity: 15,
        },
        superAuth
      );
      assert.equal(cB.status, 201);
      createdClassIds.push(cB.json.data.id);

      const lA = await api(
        'POST',
        '/api/admin/learners?institutionId=1',
        {
          name: 'Wave2 Learner A',
          email: emailA,
          program: 'SHINE Program',
          className: clsAName,
          status: 'Active',
        },
        superAuth
      );
      assert.equal(lA.status, 201);
      const idA = lA.json.data.id;
      const pwdA = String(lA.json.data.tempPassword || '');
      assert.ok(pwdA.length >= 10);

      const lB = await api(
        'POST',
        '/api/admin/learners?institutionId=1',
        {
          name: 'Wave2 Learner B',
          email: emailB,
          program: 'SHINE Program',
          className: clsAName,
          status: 'Active',
        },
        superAuth
      );
      assert.equal(lB.status, 201);
      const codeB = String(lB.json.data.learnerId);

      // 1. Live DB summary meta + isTruncated check
      const metaRes = await api(
        'GET',
        '/api/admin/learners?limit=1&institutionId=1',
        undefined,
        superAuth
      );
      assert.equal(metaRes.status, 200);
      assert.equal(typeof metaRes.json.meta?.summary?.total, 'number');
      assert.equal(typeof metaRes.json.meta?.summary?.active, 'number');
      assert.equal(typeof metaRes.json.meta?.summary?.atRisk, 'number');
      assert.equal(typeof metaRes.json.meta?.summary?.inactive, 'number');
      assert.equal(typeof metaRes.json.meta?.summary?.newLast30Days, 'number');
      assert.ok(metaRes.json.meta.summary.total >= 2);
      assert.equal(metaRes.json.meta.isTruncated, true);

      // 2. Edit learnerA across all editable fields
      const editRes = await api(
        'PUT',
        `/api/admin/learners/${idA}?institutionId=1`,
        {
          name: 'Wave2 Edited Name',
          email: editedEmailA,
          learnerId: editedCodeA,
          program: 'GLORY Program',
          className: clsBName,
          status: 'At Risk',
        },
        superAuth
      );
      assert.equal(editRes.status, 200);
      assert.equal(editRes.json.success, true);

      // Verify learners table
      const [lRows]: any = await pool.query(
        'SELECT learner_id, name, email, program, class_name, status FROM learners WHERE id = ? LIMIT 1',
        [idA]
      );
      assert.equal(lRows[0]?.learner_id, editedCodeA);
      assert.equal(lRows[0]?.name, 'Wave2 Edited Name');
      assert.equal(lRows[0]?.email, editedEmailA);
      assert.equal(lRows[0]?.program, 'GLORY Program');
      assert.equal(lRows[0]?.class_name, clsBName);
      assert.equal(lRows[0]?.status, 'At Risk');

      // Verify users table synced + login works with NEW email and rejects OLD email
      const [uRows]: any = await pool.query(
        'SELECT name, email, is_active FROM users WHERE LOWER(email) = ? LIMIT 1',
        [editedEmailA]
      );
      assert.equal(uRows.length, 1);
      assert.equal(uRows[0].name, 'Wave2 Edited Name');
      assert.equal(Number(uRows[0].is_active), 1);

      const oldLogin = await api('POST', '/api/auth/login', { email: emailA, password: pwdA });
      assert.equal(oldLogin.status, 401);

      const newLogin = await api('POST', '/api/auth/login', {
        email: editedEmailA,
        password: pwdA,
      });
      assert.equal(newLogin.status, 200);
      assert.ok(newLogin.json.data?.token);

      // Verify teacher_students synced
      const [tsRows]: any = await pool.query(
        'SELECT student_id_code, name, email, class_code, status FROM teacher_students WHERE LOWER(email) = ? LIMIT 1',
        [editedEmailA]
      );
      assert.equal(tsRows.length, 1);
      assert.equal(tsRows[0].student_id_code, editedCodeA);
      assert.equal(tsRows[0].class_code, clsBName);
      assert.equal(tsRows[0].status, 'At Risk');

      // Verify classes.enrolled counts updated for BOTH old & new class
      const [clsRows]: any = await pool.query(
        'SELECT name, enrolled FROM classes WHERE name IN (?, ?)',
        [clsAName, clsBName]
      );
      const clsMap = new Map(clsRows.map((r: any) => [String(r.name), Number(r.enrolled)]));
      assert.equal(clsMap.get(clsAName), 1);
      assert.equal(clsMap.get(clsBName), 1);

      // Verify program_payments email/name synced
      const [payRows]: any = await pool.query(
        'SELECT student_email, student_name FROM program_payments WHERE LOWER(student_email) = ? LIMIT 1',
        [editedEmailA]
      );
      assert.equal(payRows.length, 1);
      assert.equal(payRows[0].student_name, 'Wave2 Edited Name');

      // 3. Conflict guards & 404 guard
      const dupEmailEdit = await api(
        'PUT',
        `/api/admin/learners/${idA}?institutionId=1`,
        { email: emailB },
        superAuth
      );
      assert.equal(dupEmailEdit.status, 409);

      const dupCodeEdit = await api(
        'PUT',
        `/api/admin/learners/${idA}?institutionId=1`,
        { learnerId: codeB },
        superAuth
      );
      assert.equal(dupCodeEdit.status, 409);

      const missingEdit = await api(
        'PUT',
        '/api/admin/learners/999999999?institutionId=1',
        { name: 'Ghost' },
        superAuth
      );
      assert.equal(missingEdit.status, 404);
    } finally {
      await pool.query('DELETE FROM program_payments WHERE LOWER(student_email) IN (?, ?, ?)', [
        emailA,
        emailB,
        editedEmailA,
      ]);
      await pool.query('DELETE FROM learners WHERE LOWER(email) IN (?, ?, ?)', [
        emailA,
        emailB,
        editedEmailA,
      ]);
      await pool.query('DELETE FROM teacher_students WHERE LOWER(email) IN (?, ?, ?)', [
        emailA,
        emailB,
        editedEmailA,
      ]);
      const [uCleanup]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) IN (?, ?, ?)',
        [emailA, emailB, editedEmailA]
      );
      for (const row of uCleanup) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [row.id]);
        await pool.query('DELETE FROM users WHERE id = ?', [row.id]);
      }
      for (const cid of createdClassIds) {
        await api('DELETE', `/api/admin/classes/${cid}?institutionId=1`, undefined, superAuth);
      }
    }
  });

  it('53. Learners Wave 3: bulk-status updates learners/users/teacher_students atomically, revokes sessions on Inactive, blocks cross-tenant & invalid statuses, and preserves status on partial PUT', async () => {
    await clearServerRateLimits();
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const emailA = `wave3-a-${ts}@student.ush.ac.id`;
    const emailB = `wave3-b-${ts}@student.ush.ac.id`;
    const emailC = `wave3-c-${ts}@campus2.ac.id`;

    try {
      const lA = await api(
        'POST',
        '/api/admin/learners?institutionId=1',
        {
          name: 'Wave3 Inst1 One',
          email: emailA,
          program: 'SHINE Program',
          className: 'Unassigned',
          status: 'Active',
        },
        superAuth
      );
      assert.equal(lA.status, 201);
      const idA = lA.json.data.id;
      const pwdA = String(lA.json.data.tempPassword);

      const lB = await api(
        'POST',
        '/api/admin/learners?institutionId=1',
        {
          name: 'Wave3 Inst1 Two',
          email: emailB,
          program: 'SHINE Program',
          className: 'Unassigned',
          status: 'Active',
        },
        superAuth
      );
      assert.equal(lB.status, 201);
      const idB = lB.json.data.id;

      const lC = await api(
        'POST',
        '/api/admin/learners?institutionId=2',
        {
          name: 'Wave3 Inst2 Isolated',
          email: emailC,
          program: 'SHINE Program',
          className: 'Unassigned',
          status: 'Active',
        },
        superAuth
      );
      assert.equal(lC.status, 201);
      const idC = lC.json.data.id;

      // 1. Bulk deactivate [idA, idB] in Campus 1 -> revokes users.is_active & login access
      const deactivateRes = await api(
        'POST',
        '/api/admin/learners/bulk-status?institutionId=1',
        { learnerIds: [idA, idB], status: 'Inactive' },
        superAuth
      );
      assert.equal(deactivateRes.status, 200);
      assert.equal(deactivateRes.json.data?.updatedCount, 2);
      assert.equal(deactivateRes.json.data?.status, 'Inactive');

      const [inactiveLearners]: any = await pool.query(
        'SELECT status FROM learners WHERE id IN (?, ?)',
        [idA, idB]
      );
      assert.ok(inactiveLearners.every((r: any) => r.status === 'Inactive'));

      const [inactiveUsers]: any = await pool.query(
        'SELECT is_active FROM users WHERE LOWER(email) IN (?, ?)',
        [emailA, emailB]
      );
      assert.equal(inactiveUsers.length, 2);
      assert.ok(inactiveUsers.every((u: any) => Number(u.is_active) === 0));

      const blockedLogin = await api('POST', '/api/auth/login', {
        email: emailA,
        password: pwdA,
      });
      assert.ok([401, 403].includes(blockedLogin.status));

      // 2. Cross-tenant guard: institutionId=1 rejects Campus 2 learner ID
      const crossTenantRes = await api(
        'POST',
        '/api/admin/learners/bulk-status?institutionId=1',
        { learnerIds: [idA, idC], status: 'Active' },
        superAuth
      );
      assert.equal(crossTenantRes.status, 400);

      // 3. Invalid status guard -> 400
      const badStatusRes = await api(
        'POST',
        '/api/admin/learners/bulk-status?institutionId=1',
        { learnerIds: [idA], status: 'Suspended' },
        superAuth
      );
      assert.equal(badStatusRes.status, 400);

      // 4. Bulk reactivate to 'At Risk' -> learners, teacher_students, and users.is_active=1 synced
      const atRiskRes = await api(
        'POST',
        '/api/admin/learners/bulk-status?institutionId=1',
        { learnerIds: [idA, idB], status: 'At Risk' },
        superAuth
      );
      assert.equal(atRiskRes.status, 200);
      assert.equal(atRiskRes.json.data?.updatedCount, 2);

      const [tsRows]: any = await pool.query(
        'SELECT status FROM teacher_students WHERE LOWER(email) IN (?, ?)',
        [emailA, emailB]
      );
      assert.equal(tsRows.length, 2);
      assert.ok(tsRows.every((r: any) => r.status === 'At Risk'));

      const restoredLogin = await api('POST', '/api/auth/login', {
        email: emailA,
        password: pwdA,
      });
      assert.equal(restoredLogin.status, 200);
      assert.ok(restoredLogin.json.data?.token);

      // 5. Regression guard: partial PUT { name } preserves 'At Risk' status (no Zod default overwrite)
      const partialRes = await api(
        'PUT',
        `/api/admin/learners/${idA}?institutionId=1`,
        { name: 'Wave3 Name Only' },
        superAuth
      );
      assert.equal(partialRes.status, 200);
      const [afterPartial]: any = await pool.query(
        'SELECT name, status FROM learners WHERE id = ? LIMIT 1',
        [idA]
      );
      assert.equal(afterPartial[0]?.name, 'Wave3 Name Only');
      assert.equal(afterPartial[0]?.status, 'At Risk');
    } finally {
      await pool.query('DELETE FROM program_payments WHERE LOWER(student_email) IN (?, ?, ?)', [
        emailA,
        emailB,
        emailC,
      ]);
      await pool.query('DELETE FROM learners WHERE LOWER(email) IN (?, ?, ?)', [
        emailA,
        emailB,
        emailC,
      ]);
      await pool.query('DELETE FROM teacher_students WHERE LOWER(email) IN (?, ?, ?)', [
        emailA,
        emailB,
        emailC,
      ]);
      const [uCleanup]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) IN (?, ?, ?)',
        [emailA, emailB, emailC]
      );
      for (const row of uCleanup) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [row.id]);
        await pool.query('DELETE FROM users WHERE id = ?', [row.id]);
      }
    }
  });

  it('54. Learners Campus Directory: /learners/campuses-summary enforces Superadmin-only RBAC, aggregates per-campus metrics accurately, and supports cross-campus quick search', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const clsName = `Dir Campus2 Class ${ts}`;
    const email = `dir-c2-${ts}@campus2.ac.id`;
    let createdClassId: string | number | null = null;

    // 1. RBAC guard: student, teacher, and institution admin are all blocked (403)
    const studentTry = await api('GET', '/api/admin/learners/campuses-summary', undefined, {
      Authorization: `Bearer ${studentToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(studentTry.status, 403);

    const teacherTry = await api('GET', '/api/admin/learners/campuses-summary', undefined, {
      Authorization: `Bearer ${teacherToken}`,
      'X-Enforce-RBAC': 'true',
    });
    assert.equal(teacherTry.status, 403);

    const [admRows]: any = await pool.query(
      "SELECT id, name, email, role, institution_id, token_version FROM users WHERE role = 'admin' AND is_active = 1 LIMIT 1"
    );
    if (admRows.length > 0) {
      const a = admRows[0];
      const admToken = jwt.sign(
        {
          id: a.id,
          name: a.name,
          email: a.email,
          role: a.role,
          institutionId: a.institution_id,
          tokenVersion: Number(a.token_version || 1),
        },
        env.JWT_SECRET,
        { expiresIn: '5m' }
      );
      const adminTry = await api('GET', '/api/admin/learners/campuses-summary', undefined, {
        Authorization: `Bearer ${admToken}`,
        'X-Enforce-RBAC': 'true',
      });
      assert.equal(adminTry.status, 403);
    }

    try {
      // 2. Baseline summary for Superadmin
      const baseRes = await api(
        'GET',
        '/api/admin/learners/campuses-summary',
        undefined,
        superAuth
      );
      assert.equal(baseRes.status, 200);
      assert.equal(baseRes.json.success, true);
      assert.ok(Array.isArray(baseRes.json.data?.campuses));
      const baseTotals = baseRes.json.data.totals;
      const baseC2 = baseRes.json.data.campuses.find((c: any) => Number(c.institutionId) === 2);
      const baseC2Learners = Number(baseC2?.totalLearners || 0);
      const baseC2AtRisk = Number(baseC2?.atRiskLearners || 0);
      const baseC2Classes = Number(baseC2?.classesCount || 0);

      // 3. Create 1 class + 1 At Risk learner in Campus 2
      const clsRes = await api(
        'POST',
        '/api/admin/classes?institutionId=2',
        {
          name: clsName,
          program: 'SHINE Program',
          tutor: 'Campus 2 Tutor',
          scheduleDay: 'Kamis',
          scheduleTime: '14:00 - 15:30',
          mode: 'Online',
          capacity: 20,
        },
        superAuth
      );
      assert.equal(clsRes.status, 201);
      createdClassId = clsRes.json.data.id;

      const learnerRes = await api(
        'POST',
        '/api/admin/learners?institutionId=2',
        {
          name: 'Campus Two Directory Learner',
          email,
          program: 'SHINE Program',
          className: clsName,
          status: 'At Risk',
        },
        superAuth
      );
      assert.equal(learnerRes.status, 201);

      // 4. Verify live MySQL aggregation incremented exact counts for Campus 2 and platform totals
      const afterRes = await api(
        'GET',
        '/api/admin/learners/campuses-summary',
        undefined,
        superAuth
      );
      assert.equal(afterRes.status, 200);
      assert.equal(afterRes.json.data.totals.totalLearners, baseTotals.totalLearners + 1);
      assert.equal(afterRes.json.data.totals.atRiskLearners, baseTotals.atRiskLearners + 1);
      assert.equal(afterRes.json.data.totals.totalClasses, baseTotals.totalClasses + 1);

      const afterC2 = afterRes.json.data.campuses.find((c: any) => Number(c.institutionId) === 2);
      assert.ok(afterC2, 'Campus 2 should appear in campus directory');
      assert.equal(afterC2.totalLearners, baseC2Learners + 1);
      assert.equal(afterC2.atRiskLearners, baseC2AtRisk + 1);
      assert.equal(afterC2.classesCount, baseC2Classes + 1);

      // 5. Cross-campus quick lookup finds Campus 2 learner without specifying institutionId
      const quickRes = await api(
        'GET',
        `/api/admin/learners?limit=10&search=${encodeURIComponent(email)}`,
        undefined,
        superAuth
      );
      assert.equal(quickRes.status, 200);
      const found = quickRes.json.data.find(
        (l: any) => String(l.email).toLowerCase() === email
      );
      assert.ok(found, 'Cross-campus quick search should find Campus 2 learner');
      assert.equal(Number(found.institutionId), 2);
    } finally {
      await pool.query('DELETE FROM program_payments WHERE LOWER(student_email) = ?', [email]);
      await pool.query('DELETE FROM learners WHERE LOWER(email) = ?', [email]);
      await pool.query('DELETE FROM teacher_students WHERE LOWER(email) = ?', [email]);
      const [uCleanup]: any = await pool.query('SELECT id FROM users WHERE LOWER(email) = ?', [
        email,
      ]);
      for (const row of uCleanup) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [row.id]);
        await pool.query('DELETE FROM users WHERE id = ?', [row.id]);
      }
      if (createdClassId !== null) {
        await api('DELETE', `/api/admin/classes/${createdClassId}?institutionId=2`, undefined, superAuth);
      }
    }
  });

  it('55. Superadmin Announcements: multi-campus listing, ?institutionId scoping, student isolation, and cross-campus status/delete resolution', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const titleC1 = `Campus1 Broadcast ${ts}`;
    const titleC2 = `Campus2 Broadcast ${ts}`;
    let idC1: number | null = null;
    let idC2: number | null = null;

    try {
      // 1. Create announcement in Campus 1 and Campus 2
      const c1Res = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: titleC1,
          content: 'Campus 1 learner update notice.',
          audience: 'All Learners',
          type: 'General',
          status: 'Published',
        },
        superAuth
      );
      assert.equal(c1Res.status, 201);
      idC1 = Number(c1Res.json.data.id);
      assert.equal(Number(c1Res.json.data.institutionId), 1);

      const c2Res = await api(
        'POST',
        '/api/admin/announcements?institutionId=2',
        {
          title: titleC2,
          content: 'Campus 2 learner update notice.',
          audience: 'All Learners',
          type: 'General',
          status: 'Published',
        },
        superAuth
      );
      assert.equal(c2Res.status, 201);
      idC2 = Number(c2Res.json.data.id);
      assert.equal(Number(c2Res.json.data.institutionId), 2);

      // 2. Superadmin GET without institutionId returns announcements across all campuses + meta.campuses
      const allRes = await api('GET', '/api/admin/announcements', undefined, superAuth);
      assert.equal(allRes.status, 200);
      assert.ok(Array.isArray(allRes.json.meta?.campuses));
      assert.ok(allRes.json.data.some((a: any) => Number(a.id) === idC1));
      assert.ok(allRes.json.data.some((a: any) => Number(a.id) === idC2));

      // 3. Superadmin GET ?institutionId=2 strictly filters to Campus 2
      const c2List = await api(
        'GET',
        '/api/admin/announcements?institutionId=2',
        undefined,
        superAuth
      );
      assert.equal(c2List.status, 200);
      assert.ok(c2List.json.data.every((a: any) => Number(a.institutionId) === 2));
      assert.ok(c2List.json.data.some((a: any) => Number(a.id) === idC2));
      assert.ok(!c2List.json.data.some((a: any) => Number(a.id) === idC1));

      // 4. Student in Campus 1 sees Campus 1 announcement and NEVER sees Campus 2 announcement
      const studentAnns = await api('GET', '/api/student/announcements', undefined, {
        Authorization: `Bearer ${studentToken}`,
      });
      assert.equal(studentAnns.status, 200);
      assert.ok(studentAnns.json.data.some((a: any) => a.title === titleC1));
      assert.ok(!studentAnns.json.data.some((a: any) => a.title === titleC2));

      // 5. Superadmin PATCH status & DELETE on Campus 2 auto-resolves institutionId without query param
      const patchC2 = await api(
        'PATCH',
        `/api/admin/announcements/${idC2}/status`,
        { status: 'Archived' },
        superAuth
      );
      assert.equal(patchC2.status, 200);
      assert.equal(Number(patchC2.json.data.institutionId), 2);

      const delC2 = await api('DELETE', `/api/admin/announcements/${idC2}`, undefined, superAuth);
      assert.equal(delC2.status, 200);
      idC2 = null;
    } finally {
      if (idC1) {
        await api('DELETE', `/api/admin/announcements/${idC1}?institutionId=1`, undefined, superAuth);
      }
      if (idC2) {
        await api('DELETE', `/api/admin/announcements/${idC2}?institutionId=2`, undefined, superAuth);
      }
    }
  });

  it('56. Announcements full Edit (PUT), Archive ENUM safety, and Scheduled auto-publish promotion', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const createdIds: number[] = [];

    try {
      // 1. Create Draft with isPinned & publishTime
      const createRes = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Draft Notice ${ts}`,
          content: 'Initial draft body',
          audience: 'All Learners',
          type: 'Academic',
          status: 'Draft',
          publishDate: '2026-12-20',
          publishTime: '14:30',
          isPinned: true,
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      const editId = Number(createRes.json.data.id);
      createdIds.push(editId);
      assert.equal(createRes.json.data.isPinned, true);
      assert.equal(createRes.json.data.publishTime, '14:30');
      assert.ok(String(createRes.json.data.authorName || '').length > 0);

      // 2. Full Edit (PUT) including status -> Archived (verifies MySQL ENUM includes Archived)
      const editRes = await api(
        'PUT',
        `/api/admin/announcements/${editId}?institutionId=1`,
        {
          title: `Updated Archived Notice ${ts}`,
          content: 'Updated message content after edit',
          type: 'Reminder',
          isPinned: false,
          status: 'Archived',
        },
        superAuth
      );
      assert.equal(editRes.status, 200);
      assert.equal(editRes.json.data.title, `Updated Archived Notice ${ts}`);
      assert.equal(editRes.json.data.type, 'Reminder');
      assert.equal(editRes.json.data.isPinned, false);
      assert.equal(editRes.json.data.status, 'Archived');

      // 3. Create one DUE Scheduled announcement (5 mins ago) and one FUTURE Scheduled announcement (+48h)
      const pastIso = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const futureIso = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
      const dueTitle = `Auto-Promoted Scheduled ${ts}`;
      const futureTitle = `Future Scheduled ${ts}`;

      const dueRes = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: dueTitle,
          content: 'This scheduled broadcast should auto-publish immediately on read.',
          audience: 'All Learners',
          type: 'General',
          status: 'Scheduled',
          scheduledAt: pastIso,
        },
        superAuth
      );
      assert.equal(dueRes.status, 201);
      const dueId = Number(dueRes.json.data.id);
      createdIds.push(dueId);

      const futureRes = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: futureTitle,
          content: 'This future broadcast must stay Scheduled and hidden from students.',
          audience: 'All Learners',
          type: 'General',
          status: 'Scheduled',
          scheduledAt: futureIso,
        },
        superAuth
      );
      assert.equal(futureRes.status, 201);
      const futureId = Number(futureRes.json.data.id);
      createdIds.push(futureId);

      // 4. Student GET triggers promoteDueScheduled -> due becomes visible, future stays hidden
      const stuList = await api('GET', '/api/student/announcements', undefined, studentAuth);
      assert.equal(stuList.status, 200);
      assert.ok(stuList.json.data.some((a: any) => Number(a.id) === dueId && a.title === dueTitle));
      assert.ok(!stuList.json.data.some((a: any) => Number(a.id) === futureId));
      assert.ok(!stuList.json.data.some((a: any) => Number(a.id) === editId));

      // Verify DB status of dueId is now 'Published' and futureId is still 'Scheduled'
      const [dbRows]: any = await pool.query(
        'SELECT id, status FROM announcements WHERE id IN (?, ?)',
        [dueId, futureId]
      );
      const statusById = new Map(dbRows.map((r: any) => [Number(r.id), String(r.status)]));
      assert.equal(statusById.get(dueId), 'Published');
      assert.equal(statusById.get(futureId), 'Scheduled');
    } finally {
      for (const id of createdIds) {
        await api('DELETE', `/api/admin/announcements/${id}?institutionId=1`, undefined, superAuth);
      }
    }
  });

  it('57. Announcements audience isolation (All Tutors vs Student), Program/Class targeting, and Teacher read-only RBAC', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const createdIds: number[] = [];

    try {
      // Resolve Rina's real enrolled program & class in Campus 1
      const [learnerRows]: any = await pool.query(
        "SELECT program, class_name FROM learners WHERE COALESCE(institution_id, 1) = 1 AND LOWER(email) = 'rina@student.ush.ac.id' LIMIT 1"
      );
      const [tsRows]: any = await pool.query(
        "SELECT program, class_code FROM teacher_students WHERE COALESCE(institution_id, 1) = 1 AND LOWER(email) = 'rina@student.ush.ac.id' LIMIT 1"
      );
      const rinaProgram =
        learnerRows[0]?.program || tsRows[0]?.program || null;
      const rinaClass =
        learnerRows[0]?.class_name || tsRows[0]?.class_code || null;

      // 1. All Tutors Published notice (MUST NOT leak to Student; MUST appear for Teacher)
      const tutorPub = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Tutor Internal Memo ${ts}`,
          content: 'Confidential grading calibration memo for tutors only.',
          audience: 'All Tutors',
          type: 'Reminder',
          status: 'Published',
        },
        superAuth
      );
      assert.equal(tutorPub.status, 201);
      const tutorPubId = Number(tutorPub.json.data.id);
      createdIds.push(tutorPubId);

      // 2. All Tutors Draft notice (MUST NOT appear for Teacher or Student)
      const tutorDraft = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Tutor Draft Memo ${ts}`,
          content: 'Unpublished draft for tutors.',
          audience: 'All Tutors',
          type: 'General',
          status: 'Draft',
        },
        superAuth
      );
      assert.equal(tutorDraft.status, 201);
      const tutorDraftId = Number(tutorDraft.json.data.id);
      createdIds.push(tutorDraftId);

      // 3. Learner notice targeted to Rina's actual program/class & pinned
      const matchedLearner = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Matched Cohort Notice ${ts}`,
          content: 'Targeted exam notice for your active class.',
          audience: 'All Learners',
          type: 'Academic',
          status: 'Published',
          targetProgram: rinaProgram || undefined,
          targetClass: rinaClass || undefined,
          isPinned: true,
        },
        superAuth
      );
      assert.equal(matchedLearner.status, 201);
      const matchedId = Number(matchedLearner.json.data.id);
      createdIds.push(matchedId);

      // 4. Learner notice targeted to a completely different class (MUST NOT appear for Rina)
      const otherClass = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Other Class Only ${ts}`,
          content: 'Should not appear for students outside NON_EXISTENT_CLASS_XYZ.',
          audience: 'All Learners',
          type: 'Academic',
          status: 'Published',
          targetClass: 'NON_EXISTENT_CLASS_XYZ',
        },
        superAuth
      );
      assert.equal(otherClass.status, 201);
      const otherClassId = Number(otherClass.json.data.id);
      createdIds.push(otherClassId);

      // Verify Student feed
      const studentRes = await api('GET', '/api/student/announcements', undefined, studentAuth);
      assert.equal(studentRes.status, 200);
      const matchedRow = studentRes.json.data.find((a: any) => Number(a.id) === matchedId);
      assert.ok(matchedRow, 'Student must see announcement targeted to their own program/class');
      assert.equal(matchedRow.important, true);
      assert.ok(
        !studentRes.json.data.some((a: any) => Number(a.id) === tutorPubId),
        'All Tutors announcement must NEVER leak to Student'
      );
      assert.ok(
        !studentRes.json.data.some((a: any) => Number(a.id) === tutorDraftId),
        'Draft announcement must NEVER appear to Student'
      );
      assert.ok(
        !studentRes.json.data.some((a: any) => Number(a.id) === otherClassId),
        'Announcement targeted to another class must NOT appear to Student'
      );

      // Verify Teacher feed is read-only & filtered to Published + All Tutors/All Users
      const teacherRes = await api('GET', '/api/admin/announcements', undefined, teacherAuth);
      assert.equal(teacherRes.status, 200);
      assert.equal(teacherRes.json.meta?.readOnly, true);
      assert.ok(
        teacherRes.json.data.some((a: any) => Number(a.id) === tutorPubId),
        'Teacher must see Published All Tutors announcement'
      );
      assert.ok(
        !teacherRes.json.data.some((a: any) => Number(a.id) === tutorDraftId),
        'Teacher must NOT see Draft announcements'
      );
      assert.ok(
        !teacherRes.json.data.some((a: any) => Number(a.id) === matchedId),
        'Teacher must NOT see All Learners-only announcements'
      );

      // Verify Teacher is blocked (403) from all write mutations
      const teacherPost = await api(
        'POST',
        '/api/admin/announcements',
        { title: 'Unauthorized Teacher Post', content: 'Blocked', audience: 'All Users' },
        teacherAuth
      );
      assert.equal(teacherPost.status, 403);

      const teacherPut = await api(
        'PUT',
        `/api/admin/announcements/${tutorPubId}`,
        { title: 'Tampered Title' },
        teacherAuth
      );
      assert.equal(teacherPut.status, 403);

      const teacherBulk = await api(
        'POST',
        '/api/admin/announcements/bulk-action',
        { ids: [tutorPubId], action: 'archive' },
        teacherAuth
      );
      assert.equal(teacherBulk.status, 403);

      const teacherDel = await api(
        'DELETE',
        `/api/admin/announcements/${tutorPubId}`,
        undefined,
        teacherAuth
      );
      assert.equal(teacherDel.status, 403);
    } finally {
      for (const id of createdIds) {
        await api('DELETE', `/api/admin/announcements/${id}?institutionId=1`, undefined, superAuth);
      }
    }
  });

  it('58. Announcements persistent read receipts (announcement_reads), idempotent unique views_count, and mark-all-read', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const createdIds: number[] = [];

    try {
      // 1. Create two Published announcements in Campus 1
      const res1 = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Read Receipt Notice 1 ${ts}`,
          content: 'Testing persistent read receipt tracking.',
          audience: 'All Users',
          type: 'General',
          status: 'Published',
        },
        superAuth
      );
      assert.equal(res1.status, 201);
      const id1 = Number(res1.json.data.id);
      createdIds.push(id1);

      const res2 = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Read Receipt Notice 2 ${ts}`,
          content: 'Testing mark-all-read persistence.',
          audience: 'All Learners',
          type: 'General',
          status: 'Published',
        },
        superAuth
      );
      assert.equal(res2.status, 201);
      const id2 = Number(res2.json.data.id);
      createdIds.push(id2);

      // 2. Initially unread for Student with 0 views
      const beforeList = await api('GET', '/api/student/announcements', undefined, studentAuth);
      assert.equal(beforeList.status, 200);
      const beforeItem1 = beforeList.json.data.find((a: any) => Number(a.id) === id1);
      assert.ok(beforeItem1);
      assert.equal(beforeItem1.isRead, false);
      assert.equal(Number(beforeItem1.viewsCount), 0);

      // 3. Student marks id1 as read TWICE -> viewsCount must remain 1 (unique per user)
      const readFirst = await api('POST', `/api/student/announcements/${id1}/read`, {}, studentAuth);
      assert.equal(readFirst.status, 200);
      assert.equal(readFirst.json.data.isRead, true);
      assert.equal(Number(readFirst.json.data.viewsCount), 1);

      const readSecond = await api('POST', `/api/student/announcements/${id1}/read`, {}, studentAuth);
      assert.equal(readSecond.status, 200);
      assert.equal(Number(readSecond.json.data.viewsCount), 1);

      // 4. Teacher marks id1 as read -> unique viewsCount increments to 2
      const teacherRead = await api('POST', `/api/admin/announcements/${id1}/read`, {}, teacherAuth);
      assert.equal(teacherRead.status, 200);
      assert.equal(teacherRead.json.data.isRead, true);
      assert.equal(Number(teacherRead.json.data.viewsCount), 2);

      // 5. Student calls read-all for [id1, id2] -> both persist as isRead: true
      const readAllRes = await api(
        'POST',
        '/api/student/announcements/read-all',
        { ids: [id1, id2] },
        studentAuth
      );
      assert.equal(readAllRes.status, 200);

      const afterList = await api('GET', '/api/student/announcements', undefined, studentAuth);
      assert.equal(afterList.status, 200);
      const afterItem1 = afterList.json.data.find((a: any) => Number(a.id) === id1);
      const afterItem2 = afterList.json.data.find((a: any) => Number(a.id) === id2);
      assert.equal(afterItem1.isRead, true);
      assert.equal(Number(afterItem1.viewsCount), 2);
      assert.equal(afterItem2.isRead, true);
      assert.equal(Number(afterItem2.viewsCount), 1);
    } finally {
      for (const id of createdIds) {
        await api('DELETE', `/api/admin/announcements/${id}?institutionId=1`, undefined, superAuth);
      }
      if (createdIds.length > 0) {
        const [leftoverReads]: any = await pool.query(
          'SELECT COUNT(*) AS cnt FROM announcement_reads WHERE announcement_id IN (?)',
          [createdIds]
        );
        assert.equal(Number(leftoverReads[0]?.cnt || 0), 0);
      }
    }
  });

  it('59. Announcements transactional Bulk Actions (publish/archive/delete + tenant guard) and Superadmin broadcastAllCampuses', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const cleanupIds: number[] = [];

    try {
      // 1. Create two Draft announcements in Campus 1
      const aRes = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Bulk Item A ${ts}`,
          content: 'Bulk action item A',
          audience: 'All Learners',
          type: 'General',
          status: 'Draft',
        },
        superAuth
      );
      assert.equal(aRes.status, 201);
      const idA = Number(aRes.json.data.id);
      cleanupIds.push(idA);

      const bRes = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Bulk Item B ${ts}`,
          content: 'Bulk action item B',
          audience: 'All Learners',
          type: 'General',
          status: 'Draft',
        },
        superAuth
      );
      assert.equal(bRes.status, 201);
      const idB = Number(bRes.json.data.id);
      cleanupIds.push(idB);

      // 2. Cross-tenant guard: bulk action scoped to Campus 2 MUST reject Campus 1 IDs
      const wrongTenantBulk = await api(
        'POST',
        '/api/admin/announcements/bulk-action',
        { ids: [idA, idB], action: 'publish', institutionId: 2 },
        superAuth
      );
      assert.ok(wrongTenantBulk.status === 400 || wrongTenantBulk.status === 404);

      // 3. Bulk publish in Campus 1
      const pubBulk = await api(
        'POST',
        '/api/admin/announcements/bulk-action',
        { ids: [idA, idB], action: 'publish', institutionId: 1 },
        superAuth
      );
      assert.equal(pubBulk.status, 200);
      assert.equal(Number(pubBulk.json.data.affectedCount), 2);

      // 4. Bulk archive in Campus 1
      const archBulk = await api(
        'POST',
        '/api/admin/announcements/bulk-action',
        { ids: [idA, idB], action: 'archive', institutionId: 1 },
        superAuth
      );
      assert.equal(archBulk.status, 200);
      const [archRows]: any = await pool.query(
        'SELECT status FROM announcements WHERE id IN (?, ?)',
        [idA, idB]
      );
      assert.equal(archRows.length, 2);
      assert.ok(archRows.every((r: any) => r.status === 'Archived'));

      // 5. Bulk delete in Campus 1
      const delBulk = await api(
        'POST',
        '/api/admin/announcements/bulk-action',
        { ids: [idA, idB], action: 'delete', institutionId: 1 },
        superAuth
      );
      assert.equal(delBulk.status, 200);
      assert.equal(Number(delBulk.json.data.affectedCount), 2);
      cleanupIds.length = 0;

      const [afterDelRows]: any = await pool.query(
        'SELECT id FROM announcements WHERE id IN (?, ?)',
        [idA, idB]
      );
      assert.equal(afterDelRows.length, 0);

      // 6. Superadmin broadcastAllCampuses creates one row per active campus transactionally
      const metaListRes = await api('GET', '/api/admin/announcements', undefined, superAuth);
      assert.equal(metaListRes.status, 200);
      const directoryCampuses: Array<{ id: number; name: string }> = Array.isArray(
        metaListRes.json.meta?.campuses
      )
        ? metaListRes.json.meta.campuses
        : [];
      const expectedCampusCount = Math.max(1, directoryCampuses.length);

      const broadcastRes = await api(
        'POST',
        '/api/admin/announcements',
        {
          title: `Platform-Wide Broadcast ${ts}`,
          content: 'Maintenance notice sent to every active campus simultaneously.',
          audience: 'All Users',
          type: 'System',
          status: 'Published',
          isPinned: true,
          broadcastAllCampuses: true,
        },
        superAuth
      );
      assert.equal(broadcastRes.status, 201);
      assert.equal(broadcastRes.json.data.broadcastAllCampuses, true);
      assert.equal(Number(broadcastRes.json.data.createdCount), expectedCampusCount);
      assert.ok(Array.isArray(broadcastRes.json.data.announcements));
      assert.equal(broadcastRes.json.data.announcements.length, expectedCampusCount);

      for (const created of broadcastRes.json.data.announcements) {
        cleanupIds.push(Number(created.id));
      }
      if (directoryCampuses.length > 0) {
        const createdInstIds = new Set(
          broadcastRes.json.data.announcements.map((c: any) => Number(c.institutionId))
        );
        for (const campus of directoryCampuses) {
          assert.ok(
            createdInstIds.has(Number(campus.id)),
            `Broadcast missing campus ID ${campus.id}`
          );
        }
      }
    } finally {
      for (const id of cleanupIds) {
        await api('DELETE', `/api/admin/announcements/${id}`, undefined, superAuth);
      }
    }
  });

  it('60. Teacher Class-Scoped Announcements CRUD, ownership/class RBAC lock, Student delivery, and live Unread Count endpoints', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const teacherAuth = { Authorization: `Bearer ${teacherToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    let teacherAnnId: number | null = null;
    let adminAnnId: number | null = null;

    try {
      // 1. Teacher GET /api/teacher/announcements returns campusNotices, myBroadcasts & assignedClasses
      const initTeacher = await api('GET', '/api/teacher/announcements', undefined, teacherAuth);
      assert.equal(initTeacher.status, 200);
      assert.ok(Array.isArray(initTeacher.json.data?.campusNotices));
      assert.ok(Array.isArray(initTeacher.json.data?.myBroadcasts));
      assert.ok(Array.isArray(initTeacher.json.meta?.assignedClasses));
      assert.ok(
        initTeacher.json.meta.assignedClasses.some(
          (c: any) => String(c.classCode || '').toUpperCase() === 'TOEFL-01'
        ),
        'Expected TOEFL-01 in Maya assigned classes'
      );

      // 2. Security lock: Teacher CANNOT broadcast to an unassigned class (403)
      const forbiddenCreate = await api(
        'POST',
        '/api/teacher/announcements',
        {
          title: `Unauthorized Class Broadcast ${ts}`,
          content: 'Must be blocked because tutor is not assigned to this class.',
          targetClass: 'UNASSIGNED_CLASS_999',
          type: 'Academic',
          status: 'Published',
        },
        teacherAuth
      );
      assert.equal(forbiddenCreate.status, 403);

      // 3. Baseline student unread count before teacher broadcasts to TOEFL-01
      const stuUnreadBefore = await api(
        'GET',
        '/api/student/announcements/unread-count',
        undefined,
        studentAuth
      );
      assert.equal(stuUnreadBefore.status, 200);
      const baseStudentUnread = Number(stuUnreadBefore.json.data.unreadCount);

      // 4. Teacher successfully broadcasts to assigned class TOEFL-01
      const broadcastTitle = `TOEFL-01 Zoom Link Update ${ts}`;
      const createTeacherAnn = await api(
        'POST',
        '/api/teacher/announcements',
        {
          title: broadcastTitle,
          content: 'Please join tomorrow session via the updated Zoom link.',
          targetClass: 'TOEFL-01',
          type: 'Academic',
          status: 'Published',
          isPinned: true,
        },
        teacherAuth
      );
      assert.equal(createTeacherAnn.status, 201);
      teacherAnnId = Number(createTeacherAnn.json.data.id);
      assert.equal(createTeacherAnn.json.data.audience, 'All Learners');
      assert.equal(createTeacherAnn.json.data.targetClass, 'TOEFL-01');
      assert.ok(Number(createTeacherAnn.json.data.authorUserId) > 0);

      // 5. Student (Rina, enrolled in TOEFL-01) receives it & unread-count increments by 1
      const stuUnreadAfter = await api(
        'GET',
        '/api/student/announcements/unread-count',
        undefined,
        studentAuth
      );
      assert.equal(stuUnreadAfter.status, 200);
      assert.equal(Number(stuUnreadAfter.json.data.unreadCount), baseStudentUnread + 1);

      const stuList = await api('GET', '/api/student/announcements', undefined, studentAuth);
      assert.equal(stuList.status, 200);
      assert.ok(
        stuList.json.data.some(
          (a: any) => Number(a.id) === teacherAnnId && a.title === broadcastTitle
        )
      );

      // Student reads it -> unread count returns to baseline
      const stuRead = await api(
        'POST',
        `/api/student/announcements/${teacherAnnId}/read`,
        {},
        studentAuth
      );
      assert.equal(stuRead.status, 200);
      const stuUnreadResolved = await api(
        'GET',
        '/api/student/announcements/unread-count',
        undefined,
        studentAuth
      );
      assert.equal(Number(stuUnreadResolved.json.data.unreadCount), baseStudentUnread);

      // 6. Teacher unread count & strict ownership guard against Admin-created notice
      const teacherUnreadBefore = await api(
        'GET',
        '/api/teacher/announcements/unread-count',
        undefined,
        teacherAuth
      );
      assert.equal(teacherUnreadBefore.status, 200);
      const baseTeacherUnread = Number(teacherUnreadBefore.json.data.unreadCount);

      const adminNotice = await api(
        'POST',
        '/api/admin/announcements?institutionId=1',
        {
          title: `Admin Tutor Memo ${ts}`,
          content: 'Official memo from Admin — tutor cannot edit or delete this.',
          audience: 'All Tutors',
          type: 'General',
          status: 'Published',
        },
        superAuth
      );
      assert.equal(adminNotice.status, 201);
      adminAnnId = Number(adminNotice.json.data.id);

      const teacherUnreadAfter = await api(
        'GET',
        '/api/teacher/announcements/unread-count',
        undefined,
        teacherAuth
      );
      assert.equal(Number(teacherUnreadAfter.json.data.unreadCount), baseTeacherUnread + 1);

      // Teacher CANNOT edit or delete Admin's notice via /api/teacher/announcements/:id
      const editAdminForbidden = await api(
        'PUT',
        `/api/teacher/announcements/${adminAnnId}`,
        { title: 'Hijacked Title' },
        teacherAuth
      );
      assert.equal(editAdminForbidden.status, 403);

      const delAdminForbidden = await api(
        'DELETE',
        `/api/teacher/announcements/${adminAnnId}`,
        undefined,
        teacherAuth
      );
      assert.equal(delAdminForbidden.status, 403);

      // Teacher marks Admin's notice as read -> teacher unread count returns to baseline
      const markTeacherRead = await api(
        'POST',
        `/api/teacher/announcements/${adminAnnId}/read`,
        {},
        teacherAuth
      );
      assert.equal(markTeacherRead.status, 200);
      const teacherUnreadResolved = await api(
        'GET',
        '/api/teacher/announcements/unread-count',
        undefined,
        teacherAuth
      );
      assert.equal(Number(teacherUnreadResolved.json.data.unreadCount), baseTeacherUnread);

      // 7. Teacher can edit own broadcast (but cannot retarget to unassigned class) and delete it
      const editOwnRes = await api(
        'PUT',
        `/api/teacher/announcements/${teacherAnnId}`,
        { title: `${broadcastTitle} (Revised)`, isPinned: false },
        teacherAuth
      );
      assert.equal(editOwnRes.status, 200);
      assert.equal(editOwnRes.json.data.title, `${broadcastTitle} (Revised)`);
      assert.equal(editOwnRes.json.data.isPinned, false);

      const retargetForbidden = await api(
        'PUT',
        `/api/teacher/announcements/${teacherAnnId}`,
        { targetClass: 'UNASSIGNED_CLASS_999' },
        teacherAuth
      );
      assert.equal(retargetForbidden.status, 403);

      const deleteOwnRes = await api(
        'DELETE',
        `/api/teacher/announcements/${teacherAnnId}`,
        undefined,
        teacherAuth
      );
      assert.equal(deleteOwnRes.status, 200);
      teacherAnnId = null;
    } finally {
      if (teacherAnnId) {
        await api('DELETE', `/api/admin/announcements/${teacherAnnId}?institutionId=1`, undefined, superAuth);
      }
      if (adminAnnId) {
        await api('DELETE', `/api/admin/announcements/${adminAnnId}?institutionId=1`, undefined, superAuth);
      }
    }
  });

  it('61. Superadmin Dashboard health-metrics: real service probes, pendingQueues, campusOverview, slim recentActivities, and distinct activeUsers fix', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const auditUserA = `Dashboard Audit A ${ts}`;
    const auditUserB = `Dashboard Audit B ${ts}`;

    try {
      // Insert two audit rows with NULL user_id and distinct user_name values today to verify distinct activeUsers fix
      await pool.query(
        `INSERT INTO audit_logs (user_id, user_name, user_role, action, resource, details, ip_address, institution_id)
         VALUES (NULL, ?, 'admin', 'UPDATE', 'SETTINGS', 'Test distinct active user A', '127.0.0.1', 1),
                (NULL, ?, 'admin', 'UPDATE', 'SETTINGS', 'Test distinct active user B', '127.0.0.1', 1)`,
        [auditUserA, auditUserB]
      );

      const res = await api('GET', '/api/superadmin/health-metrics', undefined, superAuth);
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);

      const data = res.json.data;

      // 1. Authoritative table counts + live DB ping latency
      assert.ok(Number(data.tables.institutions) >= 1);
      assert.equal(typeof data.tables.activeUsers, 'number');
      assert.equal(typeof data.tables.programs, 'number');
      assert.equal(typeof data.tables.courses, 'number');
      assert.ok(Number(data.runtime.dbLatencyMs) >= 1);

      // 2. Real service probes
      assert.ok(Array.isArray(data.services));
      const dbService = data.services.find((s: any) => s.key === 'database');
      const emailService = data.services.find((s: any) => s.key === 'email');
      const storageService = data.services.find((s: any) => s.key === 'storage');
      assert.ok(dbService && dbService.status === 'operational' && String(dbService.detail).includes('ms ping'));
      assert.ok(emailService && ['operational', 'not_configured'].includes(emailService.status));
      assert.ok(storageService && ['operational', 'degraded'].includes(storageService.status));

      // 3. Pending operational queues
      assert.ok(data.pendingQueues);
      assert.equal(typeof data.pendingQueues.pendingPayments, 'number');
      assert.equal(typeof data.pendingQueues.pendingPaymentsAmount, 'number');
      assert.equal(typeof data.pendingQueues.pendingProposals, 'number');
      assert.equal(typeof data.pendingQueues.pendingCourses, 'number');
      assert.equal(typeof data.pendingQueues.openTickets, 'number');

      // 4. Multi-campus overview snapshot
      assert.ok(Array.isArray(data.campusOverview) && data.campusOverview.length >= 1);
      const firstCampus = data.campusOverview[0];
      assert.ok(Number(firstCampus.institutionId) >= 1);
      assert.ok(String(firstCampus.name).length > 0);
      assert.equal(typeof firstCampus.learnersCount, 'number');
      assert.equal(typeof firstCampus.tutorsCount, 'number');
      assert.equal(typeof firstCampus.classesCount, 'number');
      assert.equal(typeof firstCampus.pendingPaymentsCount, 'number');

      // 5. Slim recent activities (max 8) & security alerts (max 4)
      assert.ok(Array.isArray(data.recentActivities) && data.recentActivities.length <= 8);
      assert.ok(Array.isArray(data.securityAlerts) && data.securityAlerts.length <= 4);

      // 6. Distinct activeUsers count today counts NULL user_id rows by user_name (>= 2)
      assert.ok(Array.isArray(data.activitySeries) && data.activitySeries.length === 7);
      const todayPoint = data.activitySeries[data.activitySeries.length - 1];
      assert.ok(
        Number(todayPoint.activeUsers) >= 2,
        `Expected today's distinct activeUsers >= 2, got ${todayPoint.activeUsers}`
      );
    } finally {
      await pool.query('DELETE FROM audit_logs WHERE user_name IN (?, ?)', [
        auditUserA,
        auditUserB,
      ]);
    }
  });

  it('62. Institutions authoritative onboarding (sequential INT ID), institution_profile sync, per-campus policies/programs, coordinator invite, and safe delete guard', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const instName = `Test Partner University ${ts}`;
    const coordEmail = `coord-${ts}@testpartner.ac.id`;
    let newInstId: number | null = null;
    let createdCoordUserId: number | null = null;

    try {
      // 1. Onboard new institution via authoritative endpoint -> allocates safe 32-bit sequential INT ID
      const createRes = await api(
        'POST',
        '/api/superadmin/institutions',
        {
          name: instName,
          shortName: '(TPU)',
          type: 'Higher Education',
          location: 'Bandung, Jawa Barat',
          address: 'Jl. Merdeka No. 45, Bandung',
          website: 'testpartner.ac.id',
          contactName: 'Dr. Raka Pratama',
          contactEmail: `pic-${ts}@testpartner.ac.id`,
          contactPhone: '+62 22 7654321',
          description: 'Automated test partner university.',
          status: 'Active',
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      newInstId = Number(createRes.json.data.institutionId);
      assert.ok(
        Number.isInteger(newInstId) && newInstId > 1 && newInstId <= 2_147_483_647,
        `Expected safe sequential INT institutionId, got ${newInstId}`
      );
      assert.equal(createRes.json.data.institution.id, `inst-${newInstId}`);
      assert.equal(createRes.json.data.institution.website, 'https://testpartner.ac.id');

      // Verify institution_profile row was automatically synced to MySQL
      const [profRows]: any = await pool.query(
        'SELECT institution_name, website FROM institution_profile WHERE institution_id = ? LIMIT 1',
        [newInstId]
      );
      assert.equal(profRows.length, 1);
      assert.equal(profRows[0].institution_name, instName);
      assert.equal(profRows[0].website, 'https://testpartner.ac.id');

      // 2. Invite Institution Admin coordinator to the newly onboarded campus (verifies zero INT overflow!)
      const inviteRes = await api(
        'POST',
        '/api/superadmin/users',
        {
          name: `Coordinator ${ts}`,
          email: coordEmail,
          password: 'CampusPassword123!',
          role: 'Institution Admin',
          institutionId: newInstId,
        },
        superAuth
      );
      assert.equal(inviteRes.status, 201);
      const [uRows]: any = await pool.query(
        'SELECT id, institution_id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [coordEmail]
      );
      assert.equal(uRows.length, 1);
      assert.equal(Number(uRows[0].institution_id), newInstId);
      createdCoordUserId = Number(uRows[0].id);

      // 3. Persist per-campus policies and verify isolation from Campus #1
      const c1Before = await api('GET', '/api/superadmin/institutions/1/details', undefined, superAuth);
      assert.equal(c1Before.status, 200);
      const c1SsoBefore = Boolean(c1Before.json.data.policies.ssoEnabled);

      const policyRes = await api(
        'PATCH',
        `/api/superadmin/institutions/${newInstId}/policies`,
        { ssoEnabled: false, autoApproveLearners: true },
        superAuth
      );
      assert.equal(policyRes.status, 200);
      assert.equal(policyRes.json.data.policies.ssoEnabled, false);
      assert.equal(policyRes.json.data.policies.autoApproveLearners, true);

      // 4. Assign programs to the new institution and verify persistence in GET /details
      const assignRes = await api(
        'PUT',
        `/api/superadmin/institutions/${newInstId}/programs`,
        { programCodes: ['SHINE', 'TOEFL'] },
        superAuth
      );
      assert.equal(assignRes.status, 200);
      assert.deepEqual(assignRes.json.data.assignedProgramCodes, ['SHINE', 'TOEFL']);

      const detailsRes = await api(
        'GET',
        `/api/superadmin/institutions/${newInstId}/details`,
        undefined,
        superAuth
      );
      assert.equal(detailsRes.status, 200);
      assert.equal(detailsRes.json.data.policies.ssoEnabled, false);
      assert.equal(detailsRes.json.data.policies.autoApproveLearners, true);
      assert.equal(Number(detailsRes.json.data.stats.adminsCount), 1);
      assert.ok(detailsRes.json.data.admins.some((a: any) => a.email === coordEmail));
      assert.ok(detailsRes.json.data.assignedProgramCodes.includes('SHINE'));
      assert.ok(detailsRes.json.data.activities.length >= 1);

      // Campus #1 policies remained completely untouched
      const c1After = await api('GET', '/api/superadmin/institutions/1/details', undefined, superAuth);
      assert.equal(Boolean(c1After.json.data.policies.ssoEnabled), c1SsoBefore);

      // 5. Safe Delete Guard: cannot delete primary #1 OR any campus with linked users (409)
      const delPrimary = await api('DELETE', '/api/superadmin/institutions/1', undefined, superAuth);
      assert.equal(delPrimary.status, 409);

      const delWithUser = await api(
        'DELETE',
        `/api/superadmin/institutions/${newInstId}`,
        undefined,
        superAuth
      );
      assert.equal(delWithUser.status, 409);

      // 6. Remove linked test user -> deleting empty campus now succeeds (200)
      await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [createdCoordUserId]);
      await pool.query('DELETE FROM users WHERE id = ?', [createdCoordUserId]);
      createdCoordUserId = null;

      const delEmpty = await api(
        'DELETE',
        `/api/superadmin/institutions/${newInstId}`,
        undefined,
        superAuth
      );
      assert.equal(delEmpty.status, 200);
      assert.equal(delEmpty.json.data.deleted, true);

      const [afterProfRows]: any = await pool.query(
        'SELECT id FROM institution_profile WHERE institution_id = ?',
        [newInstId]
      );
      assert.equal(afterProfRows.length, 0);
      newInstId = null;
    } finally {
      if (createdCoordUserId) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [createdCoordUserId]);
        await pool.query('DELETE FROM users WHERE id = ?', [createdCoordUserId]);
      }
      if (newInstId) {
        await api('DELETE', `/api/superadmin/institutions/${newInstId}`, undefined, superAuth);
      }
    }
  });

  it('63. User Management PATCH /users/:id (edit, role change, campus transfer + JWT revocation), global search, live activity, bulk-status, and safe delete', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const emailA = `um-learner-${ts}@elingway.test`;
    const emailB = `um-tutor-${ts}@elingway.test`;
    const pwd = 'UserMgmtPass123!';
    let userAId: number | null = null;
    let userBId: number | null = null;

    try {
      // 1. Create temporary Learner (Campus 1) and Tutor (Campus 1) via POST /api/superadmin/users
      const createA = await api(
        'POST',
        '/api/superadmin/users',
        {
          name: `UM Learner ${ts}`,
          email: emailA,
          password: pwd,
          role: 'Learner',
          phone: '+628111000111',
          institutionId: 1,
        },
        superAuth
      );
      assert.equal(createA.status, 201);
      userAId = Number(createA.json.data.id);
      assert.ok(userAId > 0);

      const createB = await api(
        'POST',
        '/api/superadmin/users',
        {
          name: `UM Tutor ${ts}`,
          email: emailB,
          password: pwd,
          role: 'Tutor',
          phone: '+628111000222',
          institutionId: 1,
        },
        superAuth
      );
      assert.equal(createB.status, 201);
      userBId = Number(createB.json.data.id);
      assert.ok(userBId > 0);

      // 2. Log in as userA and verify initial JWT works
      const loginA = await api('POST', '/api/auth/login', { email: emailA, password: pwd });
      assert.equal(loginA.status, 200);
      const tokenA = String(loginA.json.data.token);
      const meBefore = await api('GET', '/api/auth/me', undefined, {
        Authorization: `Bearer ${tokenA}`,
      });
      assert.equal(meBefore.status, 200);

      // 3. PATCH /users/:id (non-privilege profile edit) -> keeps session alive & syncs learners.name
      const renamedA = `UM Learner Renamed ${ts}`;
      const patchProfile = await api(
        'PATCH',
        `/api/superadmin/users/${userAId}`,
        { name: renamedA, phone: '+628999888777' },
        superAuth
      );
      assert.equal(patchProfile.status, 200);
      assert.equal(patchProfile.json.data.name, renamedA);
      assert.equal(patchProfile.json.data.sessionRevoked, false);

      const meStillValid = await api('GET', '/api/auth/me', undefined, {
        Authorization: `Bearer ${tokenA}`,
      });
      assert.equal(meStillValid.status, 200);

      const [lrnAfterRename]: any = await pool.query(
        'SELECT name, institution_id FROM learners WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [emailA]
      );
      assert.equal(lrnAfterRename.length, 1);
      assert.equal(lrnAfterRename[0].name, renamedA);

      // 4. PATCH /users/:id (change role -> Tutor & transfer campus 1 -> 2) -> revokes JWT & syncs learners.institution_id
      const patchTransfer = await api(
        'PATCH',
        `/api/superadmin/users/${userAId}`,
        { role: 'Tutor', institutionId: 2 },
        superAuth
      );
      assert.equal(patchTransfer.status, 200);
      assert.equal(patchTransfer.json.data.role, 'Tutor');
      assert.equal(Number(patchTransfer.json.data.institutionId), 2);
      assert.equal(patchTransfer.json.data.sessionRevoked, true);

      // Old JWT MUST now be rejected (token_version incremented & cache invalidated)
      const meRevoked = await api('GET', '/api/auth/me', undefined, {
        Authorization: `Bearer ${tokenA}`,
      });
      assert.equal(meRevoked.status, 401);

      const [lrnAfterTransfer]: any = await pool.query(
        'SELECT institution_id FROM learners WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [emailA]
      );
      assert.equal(Number(lrnAfterTransfer[0]?.institution_id), 2);

      // 5. GET /users/search?q=... -> cross-campus lookup returns userA with campus 2 & updated role
      const shortSearch = await api('GET', '/api/superadmin/users/search?q=a', undefined, superAuth);
      assert.equal(shortSearch.status, 200);
      assert.deepEqual(shortSearch.json.data, []);

      const searchRes = await api(
        'GET',
        `/api/superadmin/users/search?q=${encodeURIComponent(emailA)}`,
        undefined,
        superAuth
      );
      assert.equal(searchRes.status, 200);
      assert.ok(Array.isArray(searchRes.json.data));
      const foundA = searchRes.json.data.find((u: any) => Number(u.id) === userAId);
      assert.ok(foundA, 'Expected cross-campus search to return userA');
      assert.equal(foundA.role, 'Tutor');
      assert.equal(Number(foundA.institutionId), 2);
      assert.ok(String(foundA.institutionName).length > 0);

      // 6. GET /users/:id/activity -> returns real audit logs for userA
      const actRes = await api(
        'GET',
        `/api/superadmin/users/${userAId}/activity`,
        undefined,
        superAuth
      );
      assert.equal(actRes.status, 200);
      assert.ok(Array.isArray(actRes.json.data) && actRes.json.data.length >= 1);
      assert.ok(
        actRes.json.data.some((entry: any) => String(entry.details).includes(emailA)),
        'Expected activity log to contain audit trail mentioning userA email'
      );

      // 7. POST /users/bulk-status -> bulk Deactivate & Activate (skips Super Admin automatically)
      const [saRows]: any = await pool.query(
        "SELECT id FROM users WHERE role = 'superadmin' LIMIT 1"
      );
      const superAdminId = Number(saRows[0]?.id || 0);
      assert.ok(superAdminId > 0);

      const bulkDeactivate = await api(
        'POST',
        '/api/superadmin/users/bulk-status',
        { ids: [userAId, userBId, superAdminId], status: 'Inactive' },
        superAuth
      );
      assert.equal(bulkDeactivate.status, 200);
      assert.equal(Number(bulkDeactivate.json.data.affectedCount), 2);
      assert.equal(Number(bulkDeactivate.json.data.skippedProtectedCount), 1);

      const [saStillActive]: any = await pool.query(
        'SELECT is_active FROM users WHERE id = ? LIMIT 1',
        [superAdminId]
      );
      assert.equal(Number(saStillActive[0]?.is_active), 1);

      const [tutInactive]: any = await pool.query(
        'SELECT status FROM tutors WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [emailB]
      );
      assert.equal(tutInactive[0]?.status, 'Inactive');

      const bulkReactivate = await api(
        'POST',
        '/api/superadmin/users/bulk-status',
        { ids: [userAId, userBId], status: 'Active' },
        superAuth
      );
      assert.equal(bulkReactivate.status, 200);
      assert.equal(Number(bulkReactivate.json.data.affectedCount), 2);

      // 7b. POST /users/reset-password -> default mode (elingway123) & custom mode (min 6 chars)
      const resetDefault = await api(
        'POST',
        '/api/superadmin/users/reset-password',
        { email: emailA, mode: 'default' },
        superAuth
      );
      assert.equal(resetDefault.status, 200);
      assert.equal(resetDefault.json.data.directReset, true);
      assert.equal(resetDefault.json.data.tempPassword, 'elingway123');

      const loginAfterDefault = await api('POST', '/api/auth/login', {
        email: emailA,
        password: 'elingway123',
      });
      assert.equal(loginAfterDefault.status, 200);

      const resetCustom = await api(
        'POST',
        '/api/superadmin/users/reset-password',
        { email: emailA, mode: 'custom', newPassword: 'custom99' },
        superAuth
      );
      assert.equal(resetCustom.status, 200);
      assert.equal(resetCustom.json.data.tempPassword, 'custom99');

      const loginAfterCustom = await api('POST', '/api/auth/login', {
        email: emailA,
        password: 'custom99',
      });
      assert.equal(loginAfterCustom.status, 200);

      // 8. DELETE /users/:id -> blocks Super Admin (403), cleanly deletes test users & side tables
      const delSuperAdmin = await api(
        'DELETE',
        `/api/superadmin/users/${superAdminId}`,
        undefined,
        superAuth
      );
      assert.equal(delSuperAdmin.status, 403);

      const delA = await api('DELETE', `/api/superadmin/users/${userAId}`, undefined, superAuth);
      assert.equal(delA.status, 200);
      assert.equal(delA.json.data.deleted, true);
      userAId = null;

      const delB = await api('DELETE', `/api/superadmin/users/${userBId}`, undefined, superAuth);
      assert.equal(delB.status, 200);
      assert.equal(delB.json.data.deleted, true);
      userBId = null;

      const [leftoverUsers]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) IN (LOWER(?), LOWER(?))',
        [emailA, emailB]
      );
      assert.equal(leftoverUsers.length, 0);

      const [leftoverLearners]: any = await pool.query(
        'SELECT id FROM learners WHERE LOWER(email) = LOWER(?)',
        [emailA]
      );
      assert.equal(leftoverLearners.length, 0);

      const [leftoverTutors]: any = await pool.query(
        'SELECT id FROM tutors WHERE LOWER(email) = LOWER(?)',
        [emailB]
      );
      assert.equal(leftoverTutors.length, 0);
    } finally {
      if (userAId) {
        await api('DELETE', `/api/superadmin/users/${userAId}`, undefined, superAuth);
      }
      if (userBId) {
        await api('DELETE', `/api/superadmin/users/${userBId}`, undefined, superAuth);
      }
    }
  });

  it('64. Tutors Roster full CRUD: auto-provisions users login, duplicate 409 guard, PUT edit & availability persistence, reset-password (default/custom + JWT revoke), status revoke, and anti-zombie DELETE', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const tutorEmail = `tutor-roster-${ts}@elingway.test`;
    let tutorRowId: number | null = null;

    try {
      // 1. Create tutor via POST /api/admin/tutors -> provisions BOTH tutors & users with default elingway123
      const createRes = await api(
        'POST',
        '/api/admin/tutors',
        {
          name: `Dr. Tutor Roster ${ts}`,
          email: tutorEmail,
          phone: '+628123450001',
          specialization: 'Speaking & IELTS',
          availability: 'Tue–Sat, 10:00–16:00',
          status: 'Active',
          institutionId: 1,
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      tutorRowId = Number(createRes.json.data.id);
      assert.ok(tutorRowId > 0);
      assert.equal(createRes.json.data.tempPassword, 'elingway123');
      assert.equal(createRes.json.data.availability, 'Tue–Sat, 10:00–16:00');

      // Duplicate email must be blocked with 409
      const dupRes = await api(
        'POST',
        '/api/admin/tutors',
        {
          name: 'Duplicate Tutor',
          email: tutorEmail,
          specialization: 'Writing',
          institutionId: 1,
        },
        superAuth
      );
      assert.equal(dupRes.status, 409);

      // 2. Provisioned tutor can sign in immediately with elingway123
      const login1 = await api('POST', '/api/auth/login', {
        email: tutorEmail,
        password: 'elingway123',
      });
      assert.equal(login1.status, 200);
      const token1 = String(login1.json.data.token);
      const me1 = await api('GET', '/api/auth/me', undefined, {
        Authorization: `Bearer ${token1}`,
      });
      assert.equal(me1.status, 200);

      // 3. PUT /api/admin/tutors/:id -> updates profile & availability and syncs users.name
      const updatedName = `Prof. Tutor Updated ${ts}`;
      const editRes = await api(
        'PUT',
        `/api/admin/tutors/${tutorRowId}`,
        {
          name: updatedName,
          phone: '+628199990002',
          specialization: 'Academic Writing & TOEFL',
          availability: 'Mon–Thu, 13:00–18:00',
        },
        superAuth
      );
      assert.equal(editRes.status, 200);
      assert.equal(editRes.json.data.name, updatedName);
      assert.equal(editRes.json.data.availability, 'Mon–Thu, 13:00–18:00');

      const listAfterEdit = await api('GET', '/api/admin/tutors?institutionId=1', undefined, superAuth);
      assert.equal(listAfterEdit.status, 200);
      const editedRow = listAfterEdit.json.data.find((t: any) => Number(t.id) === tutorRowId);
      assert.ok(editedRow);
      assert.equal(editedRow.availability, 'Mon–Thu, 13:00–18:00');

      // 4. POST /api/admin/tutors/reset-password -> custom mode revokes old JWT & allows new password
      const resetCustom = await api(
        'POST',
        '/api/admin/tutors/reset-password',
        { email: tutorEmail, mode: 'custom', newPassword: 'tutorNew99', institutionId: 1 },
        superAuth
      );
      assert.equal(resetCustom.status, 200);
      assert.equal(resetCustom.json.data.tempPassword, 'tutorNew99');

      const meRevokedAfterReset = await api('GET', '/api/auth/me', undefined, {
        Authorization: `Bearer ${token1}`,
      });
      assert.equal(meRevokedAfterReset.status, 401);

      const login2 = await api('POST', '/api/auth/login', {
        email: tutorEmail,
        password: 'tutorNew99',
      });
      assert.equal(login2.status, 200);
      const token2 = String(login2.json.data.token);

      // Default reset restores elingway123
      const resetDefault = await api(
        'POST',
        '/api/admin/tutors/reset-password',
        { email: tutorEmail, mode: 'default', institutionId: 1 },
        superAuth
      );
      assert.equal(resetDefault.status, 200);
      assert.equal(resetDefault.json.data.tempPassword, 'elingway123');

      const login3 = await api('POST', '/api/auth/login', {
        email: tutorEmail,
        password: 'elingway123',
      });
      assert.equal(login3.status, 200);
      const token3 = String(login3.json.data.token);

      // 5. PATCH /api/admin/tutors/:id/status -> Inactive revokes active JWT immediately
      const deactivateRes = await api(
        'PATCH',
        `/api/admin/tutors/${tutorRowId}/status`,
        { status: 'Inactive' },
        superAuth
      );
      assert.equal(deactivateRes.status, 200);

      const meAfterDeactivate = await api('GET', '/api/auth/me', undefined, {
        Authorization: `Bearer ${token3}`,
      });
      assert.equal(meAfterDeactivate.status, 401);
      assert.ok(token2.length > 0);

      // 6. DELETE /api/admin/tutors/:id -> deletes BOTH tutors & users (no zombie resurrection on next GET)
      const delRes = await api('DELETE', `/api/admin/tutors/${tutorRowId}`, undefined, superAuth);
      assert.equal(delRes.status, 200);
      assert.equal(delRes.json.data.deleted, true);
      tutorRowId = null;

      const listAfterDelete = await api('GET', '/api/admin/tutors?institutionId=1', undefined, superAuth);
      assert.equal(listAfterDelete.status, 200);
      assert.ok(
        !listAfterDelete.json.data.some((t: any) => String(t.email).toLowerCase() === tutorEmail),
        'Deleted tutor must NOT resurrect as a zombie after GET /api/admin/tutors'
      );

      const [leftoverUsers]: any = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER(?)',
        [tutorEmail]
      );
      assert.equal(leftoverUsers.length, 0);
    } finally {
      if (tutorRowId) {
        await api('DELETE', `/api/admin/tutors/${tutorRowId}`, undefined, superAuth);
      }
      await pool.query('DELETE FROM tutors WHERE LOWER(email) = LOWER(?)', [tutorEmail]);
      await pool.query('DELETE FROM users WHERE LOWER(email) = LOWER(?)', [tutorEmail]);
    }
  });

  it('65. Program Overview GET /api/admin/overview supports scope=all & institutionId, parallel live stats, classesCount per program, and live audit_logs activities', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const markerDetail = `Program Overview Live Audit Probe ${ts}`;
    let insertedAuditId: number | null = null;

    try {
      const [auditIns]: any = await pool.query(
        `INSERT INTO audit_logs (user_name, user_role, action, resource, details, ip_address, institution_id)
         VALUES ('Overview Probe', 'superadmin', 'UPDATE', 'PROGRAMS', ?, '127.0.0.1', 1)`,
        [markerDetail]
      );
      insertedAuditId = Number(auditIns.insertId);

      // 1. All-campuses aggregated scope
      const allRes = await api('GET', '/api/admin/overview?scope=all', undefined, superAuth);
      assert.equal(allRes.status, 200);
      assert.equal(allRes.json.data.scope.mode, 'all');
      assert.equal(allRes.json.data.scope.institutionId, null);
      assert.equal(allRes.json.data.stats.length, 4);
      assert.ok(Array.isArray(allRes.json.data.programs));
      if (allRes.json.data.programs.length > 0) {
        assert.equal(typeof allRes.json.data.programs[0].classesCount, 'number');
      }
      assert.ok(
        allRes.json.data.activities.some((a: any) => String(a.subtitle).includes(markerDetail)),
        'Expected live audit_logs entry to appear in Program Overview activities'
      );

      // 2. Single-campus scoped overview
      const campus1Res = await api('GET', '/api/admin/overview?institutionId=1', undefined, superAuth);
      assert.equal(campus1Res.status, 200);
      assert.equal(campus1Res.json.data.scope.mode, 'campus');
      assert.equal(Number(campus1Res.json.data.scope.institutionId), 1);
      assert.equal(campus1Res.json.data.stats.length, 4);
      assert.ok(Array.isArray(campus1Res.json.data.milestones));
    } finally {
      if (insertedAuditId) {
        await pool.query('DELETE FROM audit_logs WHERE id = ?', [insertedAuditId]);
      }
    }
  });

  it('66. Course & Content: Superadmin direct Publish, PUT /api/admin/courses/:id edit, GET /api/admin/course-resources live sub-tabs, and DELETE cleanup', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    let courseId: number | null = null;

    try {
      // 1. Superadmin creates a course directly as Published
      const createRes = await api(
        'POST',
        '/api/admin/courses',
        {
          title: `Course Audit ${ts}`,
          category: 'Speaking',
          categoryKey: 'speaking',
          categoryColor: 'emerald',
          program: 'SHINE Program',
          description: 'Automated course lifecycle verification.',
          unitsCount: 8,
          materialsCount: 16,
          status: 'Published',
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      courseId = Number(createRes.json.data.id);
      assert.ok(courseId > 0);
      assert.equal(createRes.json.data.status, 'Published');

      // 2. PUT /api/admin/courses/:id updates metadata & status
      const updatedTitle = `Course Audit Updated ${ts}`;
      const editRes = await api(
        'PUT',
        `/api/admin/courses/${courseId}`,
        {
          title: updatedTitle,
          description: 'Updated description for course audit.',
          unitsCount: 12,
          status: 'Draft',
        },
        superAuth
      );
      assert.equal(editRes.status, 200);
      assert.equal(editRes.json.data.title, updatedTitle);
      assert.equal(Number(editRes.json.data.unitsCount), 12);
      assert.equal(editRes.json.data.status, 'Draft');

      // 3. GET /api/admin/course-resources returns live learningUnits, materials, and questions arrays
      const resourcesRes = await api('GET', '/api/admin/course-resources', undefined, superAuth);
      assert.equal(resourcesRes.status, 200);
      assert.ok(Array.isArray(resourcesRes.json.data.learningUnits));
      assert.ok(Array.isArray(resourcesRes.json.data.materials));
      assert.ok(Array.isArray(resourcesRes.json.data.questions));

      // 4. DELETE /api/admin/courses/:id cleans up temp course
      const delRes = await api('DELETE', `/api/admin/courses/${courseId}`, undefined, superAuth);
      assert.equal(delRes.status, 200);
      courseId = null;
    } finally {
      if (courseId) {
        await api('DELETE', `/api/admin/courses/${courseId}`, undefined, superAuth);
      }
    }
  });

  it('67. Classes & Scheduling: full scheduling options baseline, unassigned tutor no-maya leak, status whitelist/404/custom-code sync, and cleanup', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const customCode = `AUD-${String(ts).slice(-5)}`;
    let classId: string | null = null;

    try {
      // 1. Scheduling options always include full baseline hours & durations even when DB has classes
      const optRes = await api('GET', '/api/admin/classes/options', undefined, superAuth);
      assert.equal(optRes.status, 200);
      const startHours: number[] = optRes.json.data.startHours;
      const durations: number[] = optRes.json.data.durations;
      assert.ok(startHours.includes(7) && startHours.includes(14) && startHours.includes(20));
      assert.ok(durations.includes(45) && durations.includes(60) && durations.includes(90) && durations.includes(120));

      // 2. Create unassigned class with custom classCode -> must NOT default tutor_email to maya@tutor.ush.ac.id
      const createRes = await api(
        'POST',
        '/api/admin/classes',
        {
          name: `Audit Class ${ts}`,
          classCode: customCode,
          program: 'SHINE Program',
          tutor: 'Pending Superadmin Assignment',
          scheduleDay: 'Mon',
          scheduleTime: '09:00 - 10:30',
          mode: 'Online',
          capacity: 15,
          room: 'Audit Room 1',
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      classId = String(createRes.json.data.id);

      const [tcRows]: any = await pool.query(
        'SELECT tutor_email FROM teacher_classes WHERE class_code = ? LIMIT 1',
        [customCode]
      );
      assert.ok(tcRows.length === 1);
      assert.notEqual(String(tcRows[0].tutor_email || ''), 'maya@tutor.ush.ac.id');

      // 3. Invalid status -> 400; nonexistent class -> 404
      const badStatusRes = await api(
        'PATCH',
        `/api/admin/classes/${classId}/status`,
        { status: 'BogusStatus' },
        superAuth
      );
      assert.equal(badStatusRes.status, 400);

      const notFoundRes = await api(
        'PATCH',
        '/api/admin/classes/99999999/status',
        { status: 'Ongoing' },
        superAuth
      );
      assert.equal(notFoundRes.status, 404);

      // 4. Valid status update syncs teaching_schedules using real custom class_code
      const okStatusRes = await api(
        'PATCH',
        `/api/admin/classes/${classId}/status`,
        { status: 'Ongoing' },
        superAuth
      );
      assert.equal(okStatusRes.status, 200);
      assert.equal(okStatusRes.json.data.status, 'Ongoing');

      const [schedRows]: any = await pool.query(
        'SELECT status FROM teaching_schedules WHERE class_code = ? LIMIT 1',
        [customCode]
      );
      assert.ok(schedRows.length === 1);
      assert.equal(schedRows[0].status, 'Live Now');

      // 5. Cleanup
      const delRes = await api('DELETE', `/api/admin/classes/${classId}`, undefined, superAuth);
      assert.equal(delRes.status, 200);
      classId = null;
    } finally {
      if (classId) {
        await api('DELETE', `/api/admin/classes/${classId}`, undefined, superAuth);
      }
    }
  });

  it('68. Assessment Schedule: title/status validation, 404 guards on update/delete, bulk-schedule status+dueDate update, and cleanup', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    let assessmentId: string | null = null;

    try {
      // 1. Missing title -> 400; invalid status -> 400
      const noTitleRes = await api(
        'POST',
        '/api/admin/assessments',
        { title: '   ', type: 'Quiz', program: 'SHINE Program' },
        superAuth
      );
      assert.equal(noTitleRes.status, 400);

      const badCreateStatus = await api(
        'POST',
        '/api/admin/assessments',
        { title: `Bad Status ${ts}`, status: 'NotAStatus' },
        superAuth
      );
      assert.equal(badCreateStatus.status, 400);

      // 2. Valid create
      const createRes = await api(
        'POST',
        '/api/admin/assessments',
        {
          title: `Audit Assessment ${ts}`,
          type: 'Quiz',
          program: 'SHINE Program',
          className: 'SHINE-A1',
          dueDate: '2026-12-20',
          status: 'Draft',
        },
        superAuth
      );
      assert.equal(createRes.status, 201);
      assessmentId = String(createRes.json.data.id);

      // 3. Invalid status update -> 400; nonexistent ID -> 404
      const badUpd = await api(
        'PATCH',
        `/api/admin/assessments/${assessmentId}/status`,
        { status: 'Bogus' },
        superAuth
      );
      assert.equal(badUpd.status, 400);

      const missingUpd = await api(
        'PATCH',
        '/api/admin/assessments/99999999/status',
        { status: 'Scheduled', dueDate: '2026-12-25' },
        superAuth
      );
      assert.equal(missingUpd.status, 404);

      const missingDel = await api(
        'DELETE',
        '/api/admin/assessments/99999999',
        undefined,
        superAuth
      );
      assert.equal(missingDel.status, 404);

      // 4. Valid status + dueDate update
      const okUpd = await api(
        'PATCH',
        `/api/admin/assessments/${assessmentId}/status`,
        { status: 'Scheduled', dueDate: '2026-12-25' },
        superAuth
      );
      assert.equal(okUpd.status, 200);
      assert.equal(okUpd.json.data.status, 'Scheduled');
      assert.equal(okUpd.json.data.dueDate, '2026-12-25');

      // 5. Cleanup
      const delRes = await api(
        'DELETE',
        `/api/admin/assessments/${assessmentId}`,
        undefined,
        superAuth
      );
      assert.equal(delRes.status, 200);
      assessmentId = null;
    } finally {
      if (assessmentId) {
        await api('DELETE', `/api/admin/assessments/${assessmentId}`, undefined, superAuth);
      }
    }
  });

  it('69. Grading & Feedback Queue: workspace returns null score & status, PATCH /api/admin/submissions/:id/verify validates & persists to MySQL', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    let subId: number | null = null;

    try {
      const [ins]: any = await pool.query(
        `INSERT INTO student_submissions
           (student_name, student_email, student_id_code, class_code, task_title, task_type, status, current_score, max_score, institution_id)
         VALUES (?, ?, ?, ?, ?, 'Individual Assignment', 'Pending', NULL, 100, 1)`,
        [`Audit Learner ${ts}`, `audit.${ts}@student.ush.ac.id`, `AUD-${String(ts).slice(-4)}`, 'SHINE-A1', `Essay Task ${ts}`]
      );
      subId = Number(ins.insertId);

      // 1. Workspace returns score: null (not 0) and status: 'Pending'
      const wsRes = await api('GET', '/api/admin/assessments/workspace', undefined, superAuth);
      assert.equal(wsRes.status, 200);
      const found = (wsRes.json.data.recentSubmissions || []).find((s: any) => String(s.id) === String(subId));
      assert.ok(found, 'Expected newly inserted pending submission in workspace');
      assert.equal(found.score, null);
      assert.equal(found.status, 'Pending');
      assert.equal(found.classCode, 'SHINE-A1');

      // 2. Validation guards: bad status -> 400, score > max -> 400, Graded without score -> 400, missing ID -> 404
      const badSt = await api('PATCH', `/api/admin/submissions/${subId}/verify`, { status: 'Invalid' }, superAuth);
      assert.equal(badSt.status, 400);

      const badScore = await api('PATCH', `/api/admin/submissions/${subId}/verify`, { status: 'Graded', score: 150 }, superAuth);
      assert.equal(badScore.status, 400);

      const missingScore = await api('PATCH', `/api/admin/submissions/${subId}/verify`, { status: 'Graded' }, superAuth);
      assert.equal(missingScore.status, 400);

      const notFound = await api('PATCH', '/api/admin/submissions/99999999/verify', { status: 'Graded', score: 90 }, superAuth);
      assert.equal(notFound.status, 404);

      // 3. Valid verify & grade persists to MySQL
      const okRes = await api(
        'PATCH',
        `/api/admin/submissions/${subId}/verify`,
        { status: 'Graded', score: 88, notes: 'Clear thesis and strong vocabulary.' },
        superAuth
      );
      assert.equal(okRes.status, 200);
      assert.equal(okRes.json.data.status, 'Graded');
      assert.equal(okRes.json.data.score, 88);

      const [dbRows]: any = await pool.query(
        'SELECT status, current_score, notes, graded_by FROM student_submissions WHERE id = ? LIMIT 1',
        [subId]
      );
      assert.equal(dbRows[0].status, 'Graded');
      assert.equal(Number(dbRows[0].current_score), 88);
      assert.equal(dbRows[0].notes, 'Clear thesis and strong vocabulary.');
      assert.ok(Boolean(dbRows[0].graded_by));
    } finally {
      if (subId) {
        await pool.query('DELETE FROM student_submissions WHERE id = ?', [subId]);
      }
    }
  });

  it('70. Payments & Course Access: multi-campus visibility, class-wide approve & revoke, and 404 guards on payment methods', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const ts = Date.now();
    const className = `PAY-CLS-${String(ts).slice(-5)}`;
    const learnerEmail = `pay.audit.${ts}@student.campus2.id`;
    let learnerId: number | null = null;
    let paymentId: number | null = null;

    try {
      // 1. Insert learner & cohort payment on institution_id = 2
      const [lrIns]: any = await pool.query(
        `INSERT INTO learners (name, email, learner_id, program, class_name, progress, status, institution_id)
         VALUES (?, ?, ?, 'GLORY Program', ?, 0, 'Active', 2)`,
        [`Cohort Learner ${ts}`, learnerEmail, `C2-${String(ts).slice(-4)}`, className]
      );
      learnerId = Number(lrIns.insertId);

      const [payIns]: any = await pool.query(
        `INSERT INTO program_payments
           (student_email, student_name, program_code, program_name, class_name, student_count, amount, currency, payment_method, status, institution_id)
         VALUES (?, ?, 'GLORY', 'GLORY Program', ?, 1, 500000, 'IDR', 'Bank Transfer', 'Pending', 2)`,
        [`class.${ts}@campus.local`, `Class ${className}`, className]
      );
      paymentId = Number(payIns.insertId);

      // 2. Superadmin GET /api/superadmin/payments sees institution 2 payment
      const listRes = await api('GET', '/api/superadmin/payments', undefined, superAuth);
      assert.equal(listRes.status, 200);
      assert.ok(
        (listRes.json.data || []).some((p: any) => String(p.id) === String(paymentId)),
        'Expected Superadmin to see payment from institution 2'
      );

      // 3. Approve payment unlocks student_programs for learner in className (institution 2)
      const accRes = await api('PATCH', `/api/superadmin/payments/${paymentId}/approve`, {}, superAuth);
      assert.equal(accRes.status, 200);

      const [spAfterAcc]: any = await pool.query(
        'SELECT id FROM student_programs WHERE institution_id = 2 AND LOWER(student_email) = LOWER(?) AND program_code = ?',
        [learnerEmail, 'GLORY']
      );
      assert.equal(spAfterAcc.length, 1);

      // 4. Reject payment revokes student_programs for learner in className too (no leak!)
      const rejRes = await api('PATCH', `/api/superadmin/payments/${paymentId}/reject`, {}, superAuth);
      assert.equal(rejRes.status, 200);

      const [spAfterRej]: any = await pool.query(
        'SELECT id FROM student_programs WHERE institution_id = 2 AND LOWER(student_email) = LOWER(?) AND program_code = ?',
        [learnerEmail, 'GLORY']
      );
      assert.equal(spAfterRej.length, 0);

      // 5. 404 guards on nonexistent payment method toggle/delete
      const badToggle = await api('PATCH', '/api/superadmin/payment-methods/99999999/toggle', {}, superAuth);
      assert.equal(badToggle.status, 404);
      const badDel = await api('DELETE', '/api/superadmin/payment-methods/99999999', undefined, superAuth);
      assert.equal(badDel.status, 404);
    } finally {
      await pool.query('DELETE FROM student_programs WHERE LOWER(student_email) = LOWER(?)', [learnerEmail]);
      if (paymentId) await pool.query('DELETE FROM program_payments WHERE id = ?', [paymentId]);
      if (learnerId) await pool.query('DELETE FROM learners WHERE id = ?', [learnerId]);
    }
  });

  it('71. Superadmin Zod validation guards reject malformed payment, payment method, and currency payloads', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };

    const badPayment = await api(
      'POST',
      '/api/superadmin/payments',
      { studentEmail: 'not-an-email', studentName: 'A', programCode: '' },
      superAuth
    );
    assert.equal(badPayment.status, 400);

    const badMethod = await api(
      'POST',
      '/api/superadmin/payment-methods',
      { name: 'X' },
      superAuth
    );
    assert.equal(badMethod.status, 400);

    const badCurrency = await api(
      'POST',
      '/api/superadmin/currencies',
      { code: '', stepValue: -5 },
      superAuth
    );
    assert.equal(badCurrency.status, 400);
  });

  it('72. Active Maintenance Mode middleware blocks non-superadmin portals with 503 while preserving Superadmin access', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };

    const initialState = await api('GET', '/api/superadmin/state', undefined, superAuth);
    assert.equal(initialState.status, 200);
    const prevGeneral = initialState.json?.data?.generalSettings || {
      platformName: 'Elingway',
      platformUrl: 'https://elingway.com',
      platformTagline: 'Learning Any Language Differently',
      supportEmail: 'support@elingway.com',
      defaultLanguage: 'English',
      contactNumber: '+62 271 123 4567',
      defaultTimezone: '(GMT+7) Asia/Jakarta',
      address: 'Surakarta, Indonesia',
    };

    try {
      const enableRes = await api(
        'PUT',
        '/api/superadmin/collections/generalSettings',
        {
          data: {
            ...prevGeneral,
            policies: { ...(prevGeneral.policies || {}), maintenanceMode: true },
          },
        },
        superAuth
      );
      assert.equal(enableRes.status, 200);

      // Non-superadmin student portal receives 503 MAINTENANCE_MODE
      const blockedStudent = await api('GET', '/api/student/dashboard', undefined, studentAuth);
      assert.equal(blockedStudent.status, 503);
      assert.equal(blockedStudent.json?.code, 'MAINTENANCE_MODE');

      // Superadmin portal remains fully accessible during maintenance
      const superHealth = await api('GET', '/api/superadmin/health-metrics', undefined, superAuth);
      assert.equal(superHealth.status, 200);
    } finally {
      await api(
        'PUT',
        '/api/superadmin/collections/generalSettings',
        {
          data: {
            ...prevGeneral,
            policies: { ...(prevGeneral.policies || {}), maintenanceMode: false },
          },
        },
        superAuth
      );
    }
  });

  it('73. SMF Early Warning Engine: student logbook, live class proof verification, and DO risk calculation (0-5 scale)', async () => {
    const superAuth = { Authorization: `Bearer ${superadminToken}`, 'X-Enforce-RBAC': 'true' };
    const studentAuth = { Authorization: `Bearer ${studentToken}`, 'X-Enforce-RBAC': 'true' };
    let logbookId: number | null = null;
    let proofId: number | null = null;

    try {
      // 1. Student creates a logbook entry
      const lbRes = await api(
        'POST',
        '/api/student/logbooks',
        {
          classCode: 'SHINE-01',
          program: 'SHINE Program',
          sessionDate: '2026-12-17',
          topic: 'Listening & Vocabulary Reflection',
          reflection: 'Practiced academic listening strategies and reviewed 20 new vocabulary items.',
          durationMinutes: 45,
        },
        studentAuth
      );
      assert.equal(lbRes.status, 201);
      logbookId = Number(lbRes.json?.data?.id);
      assert.ok(logbookId > 0);

      // 2. Student submits live class attendance proof
      const proofRes = await api(
        'POST',
        '/api/student/live-proofs',
        {
          classCode: 'SHINE-01',
          className: 'SHINE Speaking A',
          sessionDate: '2026-12-17',
          proofType: 'upload',
          proofUrl: '/image/sample-live-proof.png',
          note: 'Attended full Zoom session',
        },
        studentAuth
      );
      assert.equal(proofRes.status, 201);
      proofId = Number(proofRes.json?.data?.id);
      assert.equal(proofRes.json?.data?.status, 'Pending');

      // 3. Superadmin/staff verifies the live class proof
      const verifyRes = await api(
        'PATCH',
        `/api/admin/smf/live-proofs/${proofId}/verify`,
        { status: 'Verified', note: 'Confirmed present in Zoom roster' },
        superAuth
      );
      assert.equal(verifyRes.status, 200);
      assert.equal(verifyRes.json?.data?.status, 'Verified');

      // 4. Early warning endpoint computes 0-5 MOELAS/FUSPOEL/OSEL-OSE scores
      const ewRes = await api('GET', '/api/admin/smf/early-warning', undefined, superAuth);
      assert.equal(ewRes.status, 200);
      assert.ok(typeof ewRes.json?.data?.summary?.doWarning === 'number');
      assert.ok(Array.isArray(ewRes.json?.data?.items));

      // 5. Student requirements endpoint returns live SMF profile
      const reqRes = await api('GET', '/api/student/smf-requirements', undefined, studentAuth);
      assert.equal(reqRes.status, 200);
      assert.ok(typeof reqRes.json?.data?.mandatoryFeedbackRequired === 'boolean');
    } finally {
      if (logbookId) await pool.query('DELETE FROM student_logbooks WHERE id = ?', [logbookId]);
      if (proofId) await pool.query('DELETE FROM live_class_proofs WHERE id = ?', [proofId]);
    }
  });
});
