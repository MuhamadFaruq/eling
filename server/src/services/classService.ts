import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const classService = {
  async getAllClasses(institutionId = 1) {
    const [rows]: any = await pool.query(
      'SELECT * FROM classes WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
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
        data.tutorAvatar || '/image/avatar-tutor-1.png',
        data.scheduleDay,
        data.scheduleTime,
        data.mode || 'Online',
        data.capacity || 20,
        data.room || 'Room 101',
        institutionId,
      ]
    );

    const classCode = data.classCode || `CLS-${result.insertId}`;
    const [tutorRows]: any = await pool.query(
      'SELECT email FROM tutors WHERE institution_id = ? AND name = ? LIMIT 1',
      [institutionId, data.tutor]
    );
    const tutorEmail = tutorRows[0]?.email || 'maya@tutor.ush.ac.id';

    await pool.query(
      `INSERT INTO teacher_classes
       (class_code, class_name, program, tutor_email, schedule_day, schedule_time, mode, enrolled_count, capacity, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON DUPLICATE KEY UPDATE
         class_name = VALUES(class_name),
         program = VALUES(program),
         schedule_day = VALUES(schedule_day),
         schedule_time = VALUES(schedule_time),
         tutor_email = VALUES(tutor_email)`,
      [
        classCode,
        data.name,
        data.program,
        tutorEmail,
        data.scheduleDay,
        data.scheduleTime,
        data.mode || 'Online',
        data.capacity || 20,
        institutionId,
      ]
    );

    await pool.query(
      `INSERT INTO teaching_schedules
       (class_code, class_name, program, topic, time_slot, day_label, room_platform, enrolled_students, status, tutor_email, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'Upcoming', ?, ?)`,
      [
        classCode,
        data.name,
        data.program,
        `${data.name} Live Session`,
        data.scheduleTime,
        data.scheduleDay,
        data.room || 'Zoom',
        tutorEmail,
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'CLASSES',
      details: `Created new class '${data.name}' (${classCode}) for ${data.program} with tutor ${data.tutor}`,
      userName: author,
      institutionId,
    });

    return { id: result.insertId, classCode, ...data };
  },

  async updateClassStatus(id: string, status: string, author = 'Admin', institutionId = 1) {
    await pool.query(
      'UPDATE classes SET status = ? WHERE id = ? AND institution_id = ?',
      [status, id, institutionId]
    );
    const classCode = `CLS-${id}`;
    const mappedSchedStatus =
      status === 'Ongoing' ? 'Live Now' : status === 'Completed' ? 'Completed' : 'Upcoming';
    await pool.query(
      'UPDATE teaching_schedules SET status = ? WHERE class_code = ? AND institution_id = ?',
      [mappedSchedStatus, classCode, institutionId]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'CLASSES',
      details: `Updated class ID ${id} status to ${status}`,
      userName: author,
      institutionId,
    });

    return { id, status };
  },

  async deleteClass(id: string, author = 'Admin', institutionId = 1) {
    const [existing]: any = await pool.query(
      'SELECT name FROM classes WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    const [result]: any = await pool.query('DELETE FROM classes WHERE id = ? AND institution_id = ?', [id, institutionId]);
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Class not found');
    }

    const classCode = `CLS-${id}`;
    const className = existing[0]?.name || '';
    await pool.query(
      'DELETE FROM teacher_classes WHERE institution_id = ? AND (class_code = ? OR class_name = ?)',
      [institutionId, classCode, className]
    );
    await pool.query(
      'DELETE FROM teaching_schedules WHERE institution_id = ? AND (class_code = ? OR class_name = ?)',
      [institutionId, classCode, className]
    );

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
