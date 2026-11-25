import { pool } from '../config/db.ts';
import { getPagination, buildPaginationMeta } from '../utils/pagination.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const learnerService = {
  async getLearners(query: any) {
    const { page, limit, offset } = getPagination(query);
    const { search, program, status, sortBy = 'id', sortOrder = 'ASC' } = query;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];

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

    // Allowed sort columns to prevent SQL injection
    const allowedSort = ['id', 'name', 'email', 'progress', 'attendance', 'avg_score', 'join_date'];
    const safeSortBy = allowedSort.includes(sortBy) ? sortBy : 'id';
    const safeOrder = String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    // Count total query
    const [countRows]: any = await pool.query(
      `SELECT COUNT(*) as total FROM learners ${whereClause}`,
      params
    );
    const total = countRows[0]?.total || 0;

    // Data query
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

  async createLearner(data: any, authorName = 'Admin') {
    const learnerId = data.learnerId || `USH24-${Math.floor(100 + Math.random() * 900)}`;
    const [result]: any = await pool.query(
      `INSERT INTO learners (learner_id, name, email, avatar, program, class_name, progress, attendance, avg_score, status, join_date)
       VALUES (?, ?, ?, ?, ?, ?, 0, 100, 0, ?, CURDATE())`,
      [
        learnerId,
        data.name,
        data.email,
        data.avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        data.program,
        data.className,
        data.status || 'Active',
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'LEARNERS',
      details: `Created learner ${data.name} (${learnerId}) in ${data.program}`,
      userName: authorName,
    });

    return { id: result.insertId, learnerId, ...data };
  },

  async updateLearner(id: string, data: any, authorName = 'Admin') {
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

    values.push(id);
    await pool.query(`UPDATE learners SET ${fields.join(', ')} WHERE id = ?`, values);

    await auditService.record({
      action: 'UPDATE',
      resource: 'LEARNERS',
      details: `Updated learner ID ${id}`,
      userName: authorName,
    });

    return { id, ...data };
  },

  async deleteLearner(id: string, authorName = 'Admin') {
    const [result]: any = await pool.query('DELETE FROM learners WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Learner not found');
    }

    await auditService.record({
      action: 'DELETE',
      resource: 'LEARNERS',
      details: `Deleted learner ID ${id}`,
      userName: authorName,
    });

    return { id, deleted: true };
  },

  async bulkAssign(learnerIds: string[], targetClass: string, authorName = 'Admin') {
    if (!learnerIds || learnerIds.length === 0) {
      throw ApiError.badRequest('No learner IDs provided');
    }
    await pool.query(
      `UPDATE learners SET class_name = ? WHERE id IN (?)`,
      [targetClass, learnerIds]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'LEARNERS',
      details: `Bulk assigned ${learnerIds.length} learners to ${targetClass}`,
      userName: authorName,
    });

    return { assignedCount: learnerIds.length, targetClass };
  },

  async exportCsv() {
    const [rows]: any = await pool.query('SELECT learner_id, name, email, program, class_name, progress, attendance, avg_score, status, join_date FROM learners ORDER BY id ASC');
    const headers = ['Learner ID', 'Name', 'Email', 'Program', 'Class', 'Progress (%)', 'Attendance (%)', 'Avg Score', 'Status', 'Join Date'];
    const csvLines = [headers.join(',')];

    for (const r of rows) {
      csvLines.push([
        `"${r.learner_id}"`,
        `"${r.name}"`,
        `"${r.email}"`,
        `"${r.program}"`,
        `"${r.class_name}"`,
        r.progress,
        r.attendance,
        r.avg_score,
        `"${r.status}"`,
        `"${r.join_date}"`,
      ].join(','));
    }

    return csvLines.join('\n');
  },
};
