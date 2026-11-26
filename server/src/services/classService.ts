import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const classService = {
  async getAllClasses(institutionId = 1) {
    const [rows]: any = await pool.query(
      'SELECT * FROM classes WHERE institution_id = ? ORDER BY id ASC',
      [institutionId]
    );
    return rows.map((c: any) => ({
      id: String(c.id),
      name: c.name,
      program: c.program,
      tutor: c.tutor,
      tutorAvatar: c.tutor_avatar,
      scheduleDay: c.schedule_day,
      scheduleTime: c.schedule_time,
      mode: c.mode,
      enrolled: c.enrolled,
      capacity: c.capacity,
      status: c.status,
      room: c.room,
    }));
  },

  async createClass(data: any, author = 'Admin', institutionId = 1) {
    const [result]: any = await pool.query(
      `INSERT INTO classes (name, program, tutor, tutor_avatar, schedule_day, schedule_time, mode, enrolled, capacity, status, room, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'Scheduled', ?, ?)`,
      [
        data.name,
        data.program,
        data.tutor,
        data.tutorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        data.scheduleDay,
        data.scheduleTime,
        data.mode || 'Online',
        data.capacity || 20,
        data.room || 'Room 101',
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'CLASSES',
      details: `Created new class '${data.name}' for ${data.program} with tutor ${data.tutor}`,
      userName: author,
      institutionId,
    });

    return { id: result.insertId, ...data };
  },

  async deleteClass(id: string, author = 'Admin', institutionId = 1) {
    const [result]: any = await pool.query('DELETE FROM classes WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Class not found');
    }

    await auditService.record({
      action: 'DELETE',
      resource: 'CLASSES',
      details: `Deleted class ID ${id}`,
      userName: author,
      institutionId,
    });

    return { id, deleted: true };
  },
};
