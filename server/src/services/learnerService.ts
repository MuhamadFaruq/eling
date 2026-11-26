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
    const [result]: any = await pool.query(
      `INSERT INTO learners (learner_id, name, email, avatar, program, class_name, progress, attendance, avg_score, status, join_date, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 0, 100, 0, ?, CURDATE(), ?)`,
      [
        learnerId,
        data.name,
        data.email,
        data.avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        data.program,
        data.className,
        data.status || 'Active',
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

    return { id: result.insertId, learnerId, ...data };
  },

  async updateLearner(id: string, data: any, authorName = 'Admin', institutionId = 1) {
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
    const [result]: any = await pool.query('DELETE FROM learners WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Learner not found');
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
    await pool.query(
      `UPDATE learners SET class_name = ? WHERE id IN (?) AND institution_id = ?`,
      [targetClass, learnerIds, institutionId]
    );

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
      'SELECT learner_id, name, email, program, class_name, progress, attendance, avg_score, status, join_date FROM learners WHERE institution_id = ? ORDER BY id ASC',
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
