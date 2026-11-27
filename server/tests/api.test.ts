import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/config/db.ts';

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
    const badProgress = await api('PATCH', '/api/teacher/classes/1/progress', {
      syllabusProgress: 150,
    });
    assert.equal(badProgress.status, 400);

    const badCollection = await api('PUT', '/api/superadmin/collections/not_a_valid_key', {
      data: [],
    });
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
    assert.ok(metrics.json.data.tables.users >= 4);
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
    assert.ok(calRes.json.data.events.length > 0);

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
    assert.ok(typeof resetToken === 'string' && resetToken.length >= 6);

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
    assert.ok(Array.isArray(stateRes.json.data.contentRecords) && stateRes.json.data.contentRecords.length > 0);
    assert.ok(Array.isArray(stateRes.json.data.assessmentRecords) && stateRes.json.data.assessmentRecords.length > 0);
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
      const match = events.find((e: any) => e.id === `db-assess-${createdIds[i]}`);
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

    // 2. Verify Admin is blocked from mutating assessments (403)
    const adminBlockedAss = await api(
      'POST',
      '/api/admin/assessments',
      { title: 'Blocked', type: 'Quiz', program: 'SHINE Program', className: 'GE-01', dueDate: '2026-06-01' },
      adminAuth
    );
    assert.equal(adminBlockedAss.status, 403);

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
        studentEmail: 'rina@student.ush.ac.id',
        studentName: 'Rina Wijaya',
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

    const ts = Date.now();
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

    const ids = [watchRes.json.data.id, gamifiedRes.json.data.id, smartRes.json.data.id];

    // Student fetches LearnSpace -> sees all 3 unit contents
    const lsBefore = await api('GET', '/api/student/learnspace', undefined, studentAuth);
    assert.equal(lsBefore.status, 200);
    const unitContents: any[] = lsBefore.json.data.unitContents || [];
    for (const id of ids) {
      assert.ok(unitContents.some((c: any) => String(c.id) === String(id)), `Missing content ${id}`);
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

    // Cleanup
    for (const id of ids) {
      await api('DELETE', `/api/superadmin/learning-contents/${id}`, undefined, superAuth);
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
});
