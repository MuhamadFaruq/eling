import { pool } from '../config/db.ts';
import { getPagination, buildPaginationMeta } from '../utils/pagination.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export const learnerService = {
  async getLearners(query: any, institutionId = 1) {
    const { page, limit, offset } = getPagination(query);
    const { search, program, status, sortBy = 'id', sortOrder = 'ASC' } = query;

    let whereClause = 'WHERE institution_id = ?';
    const params: any[] = [institutionId];

    if (search) {
      whereClause += ' AND (name LIKE ? OR email LIKE ? OR learner_id LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (program && program !== 'All' && program !== 'All Programs') {
      whereClause += ' AND program = ?';
      params.push(program);
    }

    if (status && status !== 'All' && status !== 'All Status') {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    const allowedSort = ['id', 'name', 'email', 'progress', 'attendance', 'avg_score', 'join_date'];
    const safeSortBy = allowedSort.includes(sortBy) ? sortBy : 'id';
    const safeOrder = String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const [countRows]: any = await pool.query(
      `SELECT COUNT(*) as total FROM learners ${whereClause}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const [rows]: any = await pool.query(
      `SELECT * FROM learners ${whereClause} ORDER BY ${safeSortBy} ${safeOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const learners = rows.map((l: any) => ({
      id: String(l.id),
      learnerId: l.learner_id,
      name: l.name,
      email: l.email,
      avatar: l.avatar,
      program: l.program,
      className: l.class_name,
      progress: l.progress,
      attendance: l.attendance,
      avgScore: l.avg_score,
      status: l.status,
      joinDate: l.join_date,
    }));

    return {
      learners,
      meta: buildPaginationMeta(total, page, limit),
    };
  },

  async createLearner(data: any, authorName = 'Admin', institutionId = 1) {
    const learnerId = data.learnerId || `USH24-${Math.floor(100 + Math.random() * 900)}`;
    const statusVal = data.status || 'Active';
    const [result]: any = await pool.query(
      `INSERT INTO learners (learner_id, name, email, avatar, program, class_name, progress, attendance, avg_score, status, join_date, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 0, 100, 0, ?, CURDATE(), ?)`,
      [
        learnerId,
        data.name,
        data.email,
        data.avatar || '/image/avatar-rina.png',
        data.program,
        data.className,
        statusVal,
        institutionId,
      ]
    );

    const mappedRosterStatus = statusVal === 'At Risk' ? 'At Risk' : 'Active';
    await pool.query(
      `INSERT INTO teacher_students
       (student_id_code, name, email, avatar, class_code, program, attendance_rate, average_score, completed_tasks, total_tasks, last_active, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 100, 0, 0, 12, 'Baru saja', ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         email = VALUES(email),
         class_code = VALUES(class_code),
         program = VALUES(program),
         status = VALUES(status)`,
      [
        learnerId,
        data.name,
        data.email,
        data.avatar || '/image/avatar-rina.png',
        data.className,
        data.program,
        mappedRosterStatus,
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'LEARNERS',
      details: `Created learner ${data.name} (${learnerId}) in ${data.program}`,
      userName: authorName,
      institutionId,
    });

    // Auto-create a Pending payment record so Superadmin can ACC before unlocking LearnSpace
    if (data.email && data.program) {
      const progRaw = String(data.program).trim();
      const [progRows]: any = await pool.query(
        `SELECT code, name, price, discount_price, currency FROM programs
         WHERE institution_id = ? AND (LOWER(name) = LOWER(?) OR UPPER(code) = UPPER(?) OR LOWER(?) LIKE CONCAT('%', LOWER(code), '%'))
         LIMIT 1`,
        [institutionId, progRaw, progRaw, progRaw]
      );
      const matchedProg = progRows[0];
      const programCode =
        matchedProg?.code ||
        (progRaw.toUpperCase().includes('GLORY')
          ? 'GLORY'
          : progRaw.toUpperCase().includes('TRIUMPH')
          ? 'TRIUMPH'
          : progRaw.toUpperCase().includes('EXCLUSIVE')
          ? 'EXCLUSIVE'
          : progRaw.toUpperCase().includes('SHINE')
          ? 'SHINE'
          : progRaw.slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, ''));
      const programName = matchedProg?.name || progRaw;
      const amount =
        matchedProg?.discount_price !== null && matchedProg?.discount_price !== undefined
          ? Number(matchedProg.discount_price)
          : Number(matchedProg?.price ?? 0);
      const currency = matchedProg?.currency || 'IDR';

      const [existingPay]: any = await pool.query(
        `SELECT id FROM program_payments
         WHERE institution_id = ? AND LOWER(student_email) = LOWER(?) AND program_code = ? AND status IN ('Pending', 'Approved')
         LIMIT 1`,
        [institutionId, data.email, programCode]
      );
      if (existingPay.length === 0) {
        await pool.query(
          `INSERT INTO program_payments
           (student_email, student_name, program_code, program_name, class_name, student_count, amount, currency, payment_method, payment_proof_note, status, institution_id)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, 'Bank Transfer', ?, 'Pending', ?)`,
          [
            String(data.email).trim().toLowerCase(),
            data.name,
            programCode,
            programName,
            String(data.className || '').trim(),
            amount,
            currency,
            `Enrolled by ${authorName} (${learnerId})`,
            institutionId,
          ]
        );
      }
    }

    return { id: result.insertId, learnerId, ...data };
  },

  async updateLearner(id: string, data: any, authorName = 'Admin', institutionId = 1) {
    const [existing]: any = await pool.query(
      'SELECT learner_id, email FROM learners WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    const fields: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
    if (data.email !== undefined) { fields.push('email = ?'); values.push(data.email); }
    if (data.program !== undefined) { fields.push('program = ?'); values.push(data.program); }
    if (data.className !== undefined) { fields.push('class_name = ?'); values.push(data.className); }
    if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
    if (data.progress !== undefined) { fields.push('progress = ?'); values.push(data.progress); }

    if (fields.length === 0) {
      throw ApiError.badRequest('No fields provided for update');
    }

    values.push(id, institutionId);
    await pool.query(`UPDATE learners SET ${fields.join(', ')} WHERE id = ? AND institution_id = ?`, values);

    if (existing.length > 0) {
      const rosterFields: string[] = [];
      const rosterVals: any[] = [];
      if (data.name !== undefined) { rosterFields.push('name = ?'); rosterVals.push(data.name); }
      if (data.email !== undefined) { rosterFields.push('email = ?'); rosterVals.push(data.email); }
      if (data.program !== undefined) { rosterFields.push('program = ?'); rosterVals.push(data.program); }
      if (data.className !== undefined) { rosterFields.push('class_code = ?'); rosterVals.push(data.className); }
      if (data.status !== undefined) {
        rosterFields.push('status = ?');
        rosterVals.push(data.status === 'At Risk' ? 'At Risk' : 'Active');
      }
      if (rosterFields.length > 0) {
        rosterVals.push(institutionId, existing[0].learner_id, existing[0].email);
        await pool.query(
          `UPDATE teacher_students SET ${rosterFields.join(', ')}
           WHERE institution_id = ? AND (student_id_code = ? OR email = ?)`,
          rosterVals
        );
      }
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'LEARNERS',
      details: `Updated learner ID ${id}`,
      userName: authorName,
      institutionId,
    });

    return { id, ...data };
  },

  async deleteLearner(id: string, authorName = 'Admin', institutionId = 1) {
    const [existing]: any = await pool.query(
      'SELECT learner_id, email FROM learners WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    const [result]: any = await pool.query('DELETE FROM learners WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Learner not found');
    }

    if (existing.length > 0) {
      await pool.query(
        'DELETE FROM teacher_students WHERE institution_id = ? AND (student_id_code = ? OR email = ?)',
        [institutionId, existing[0].learner_id, existing[0].email]
      );
    }

    await auditService.record({
      action: 'DELETE',
      resource: 'LEARNERS',
      details: `Deleted learner ID ${id}`,
      userName: authorName,
      institutionId,
    });

    return { id, deleted: true };
  },

  async bulkAssign(learnerIds: string[], targetClass: string, authorName = 'Admin', institutionId = 1) {
    if (!learnerIds || learnerIds.length === 0) {
      throw ApiError.badRequest('No learner IDs provided');
    }
    const [existing]: any = await pool.query(
      'SELECT learner_id, email FROM learners WHERE id IN (?) AND institution_id = ?',
      [learnerIds, institutionId]
    );
    await pool.query(
      `UPDATE learners SET class_name = ? WHERE id IN (?) AND institution_id = ?`,
      [targetClass, learnerIds, institutionId]
    );

    if (existing.length > 0) {
      const codes = existing.map((e: any) => e.learner_id);
      await pool.query(
        'UPDATE teacher_students SET class_code = ? WHERE institution_id = ? AND student_id_code IN (?)',
        [targetClass, institutionId, codes]
      );
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'LEARNERS',
      details: `Bulk assigned ${learnerIds.length} learners to ${targetClass}`,
      userName: authorName,
      institutionId,
    });

    return { assignedCount: learnerIds.length, targetClass };
  },

  async exportCsv(institutionId = 1) {
    const [rows]: any = await pool.query(
      'SELECT learner_id, name, email, program, class_name, progress, attendance, avg_score, status, join_date FROM learners WHERE institution_id = ? ORDER BY id ASC LIMIT 5000',
      [institutionId]
    );
    const headers = ['Learner ID', 'Name', 'Email', 'Program', 'Class', 'Progress (%)', 'Attendance (%)', 'Avg Score', 'Status', 'Join Date'];
    const csvLines = [headers.join(',')];

    for (const r of rows) {
      csvLines.push([
        sanitizeCsvCell(r.learner_id),
        sanitizeCsvCell(r.name),
        sanitizeCsvCell(r.email),
        sanitizeCsvCell(r.program),
        sanitizeCsvCell(r.class_name),
        r.progress,
        r.attendance,
        r.avg_score,
        sanitizeCsvCell(r.status),
        sanitizeCsvCell(r.join_date),
      ].join(','));
    }

    return csvLines.join('\n');
  },
};
