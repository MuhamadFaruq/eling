import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const classService = {
  async getAllClasses() {
    const [rows]: any = await pool.query('SELECT * FROM classes ORDER BY id ASC');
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

  async createClass(data: any, author = 'Admin') {
    const [result]: any = await pool.query(
      `INSERT INTO classes (name, program, tutor, tutor_avatar, schedule_day, schedule_time, mode, enrolled, capacity, status, room)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'Scheduled', ?)`,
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
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'CLASSES',
      details: `Created new class '${data.name}' for ${data.program} with tutor ${data.tutor}`,
      userName: author,
    });

    return { id: result.insertId, ...data };
  },

  async deleteClass(id: string, author = 'Admin') {
    const [result]: any = await pool.query('DELETE FROM classes WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Class not found');
    }

    await auditService.record({
      action: 'DELETE',
      resource: 'CLASSES',
      details: `Deleted class ID ${id}`,
      userName: author,
    });

    return { id, deleted: true };
  },
};
