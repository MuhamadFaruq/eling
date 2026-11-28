import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const classService = {
  async getAllClasses(institutionId = 1) {
    const [rows]: any = await pool.query(
      'SELECT * FROM classes WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );
    const [learnerRows]: any = await pool.query(
      'SELECT id, class_name, program FROM learners WHERE institution_id = ?',
      [institutionId]
    );

    return rows.map((c: any) => {
      const classCode = String(c.class_code || `CLS-${c.id}`);
      const cc = classCode.toLowerCase();
      const cn = String(c.name || '').toLowerCase();
      const cp = String(c.program || '').toLowerCase();

      const matchedCount = (learnerRows || []).filter((l: any) => {
        const lc = String(l.class_name || '').toLowerCase();
        const lp = String(l.program || '').toLowerCase();
        return (
          (lc && (lc === cc || cn.includes(lc) || lc.includes(cc))) ||
          (lp && (lp === cp || cp.includes(lp) || lp.includes(cp)))
        );
      }).length;

      const configuredCap = Number(c.capacity ?? 0);
      const effectiveCapacity = configuredCap > 0 ? Math.max(configuredCap, matchedCount) : Math.max(matchedCount, 1);

      return {
        id: String(c.id),
        classCode,
        name: c.name,
        program: c.program,
        tutor: c.tutor,
        tutorAvatar: c.tutor_avatar,
        scheduleDay: c.schedule_day,
        scheduleTime: c.schedule_time,
        scheduleDate: c.schedule_date || '',
        mode: c.mode,
        enrolled: matchedCount,
        capacity: effectiveCapacity,
        status: c.status,
        room: c.room,
        meetingUrl: c.meeting_url || '',
        skillFocus: Number(c.skill_focus_set) ? c.skill_focus || null : null,
        topic: c.topic || '',
        notes: c.notes || '',
        cohort: c.cohort || '',
      };
    });
  },

  async createClass(data: any, author = 'Admin', institutionId = 1) {
    let resolvedCapacity = Number(data.capacity || 0);
    if (!resolvedCapacity) {
      const [cntRows]: any = await pool.query(
        'SELECT COUNT(*) AS cnt FROM learners WHERE institution_id = ? AND LOWER(program) LIKE ?',
        [institutionId, `%${String(data.program || '').toLowerCase()}%`]
      );
      resolvedCapacity = Math.max(Number(cntRows[0]?.cnt || 0), 10);
    }

    const [result]: any = await pool.query(
      `INSERT INTO classes
         (name, class_code, program, tutor, tutor_avatar, schedule_day, schedule_time, schedule_date, mode, enrolled, capacity, status, room, meeting_url, skill_focus, skill_focus_set, topic, notes, cohort, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'Scheduled', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name,
        data.classCode || null,
        data.program,
        data.tutor,
        data.tutorAvatar || '/image/avatar-tutor-1.png',
        data.scheduleDay,
        data.scheduleTime,
        data.scheduleDate || null,
        data.mode || 'Online',
        resolvedCapacity,
        data.room || 'Elingway Live Room A',
        data.meetingUrl || null,
        data.skillFocus || null,
        data.skillFocus ? 1 : 0,
        data.topic || null,
        data.notes || null,
        data.cohort || null,
        institutionId,
      ]
    );

    const classCode = data.classCode || `CLS-${result.insertId}`;
    if (!data.classCode) {
      await pool.query('UPDATE classes SET class_code = ? WHERE id = ?', [classCode, result.insertId]);
    }
    const [tutorRows]: any = await pool.query(
      'SELECT email FROM tutors WHERE institution_id = ? AND name = ? LIMIT 1',
      [institutionId, data.tutor]
    );
    const tutorEmail = tutorRows[0]?.email || 'maya@tutor.ush.ac.id';

    await pool.query(
      `INSERT INTO teacher_classes
       (class_code, class_name, program, tutor_email, schedule_day, schedule_time, mode, enrolled_count, capacity, skill_focus, skill_focus_set, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         class_name = VALUES(class_name),
         program = VALUES(program),
         schedule_day = VALUES(schedule_day),
         schedule_time = VALUES(schedule_time),
         tutor_email = VALUES(tutor_email),
         skill_focus = VALUES(skill_focus),
         skill_focus_set = VALUES(skill_focus_set)`,
      [
        classCode,
        data.name,
        data.program,
        tutorEmail,
        data.scheduleDay,
        data.scheduleTime,
        data.mode || 'Online',
        resolvedCapacity,
        data.skillFocus || null,
        data.skillFocus ? 1 : 0,
        institutionId,
      ]
    );

    await pool.query(
      `INSERT INTO teaching_schedules
       (class_code, class_name, program, topic, time_slot, day_label, room_platform, meeting_link, enrolled_students, status, tutor_email, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'Upcoming', ?, ?)`,
      [
        classCode,
        data.name,
        data.program,
        data.topic || `${data.name} Live Session`,
        data.scheduleTime,
        data.scheduleDay,
        data.room || 'Zoom',
        data.meetingUrl || 'https://zoom.us',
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

    return { id: String(result.insertId), classCode, ...data };
  },

  async updateClass(id: string, data: any, author = 'Admin', institutionId = 1, canManageTeachers = false) {
    const [existingRows]: any = await pool.query(
      'SELECT * FROM classes WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (!existingRows.length) {
      throw ApiError.notFound('Class not found');
    }
    const prev = existingRows[0];
    const nextName = data.name ?? prev.name;
    const nextCode = data.classCode ?? prev.class_code ?? `CLS-${id}`;
    const nextProgram = data.program ?? prev.program;
    const nextTutor = canManageTeachers && data.tutor ? data.tutor : prev.tutor;
    const nextDay = data.scheduleDay ?? prev.schedule_day;
    const nextTime = data.scheduleTime ?? prev.schedule_time;
    const nextDate = data.scheduleDate !== undefined ? data.scheduleDate : prev.schedule_date;
    const nextMode = data.mode ?? prev.mode;
    const nextCapacity = data.capacity ?? prev.capacity;
    const nextRoom = data.room !== undefined ? data.room : prev.room;
    const nextMeetingUrl = data.meetingUrl !== undefined ? data.meetingUrl : prev.meeting_url;
    const skillExplicit = data.skillFocus !== undefined;
    const nextSkillFocus = skillExplicit ? data.skillFocus || null : prev.skill_focus || null;
    const nextSkillSet = skillExplicit ? (data.skillFocus ? 1 : 0) : Number(prev.skill_focus_set) ? 1 : 0;
    const nextTopic = data.topic !== undefined ? data.topic : prev.topic;
    const nextNotes = data.notes !== undefined ? data.notes : prev.notes;
    const nextCohort = data.cohort !== undefined ? data.cohort : prev.cohort;

    await pool.query(
      `UPDATE classes
       SET name = ?, class_code = ?, program = ?, tutor = ?, schedule_day = ?, schedule_time = ?,
           schedule_date = ?, mode = ?, capacity = ?, room = ?, meeting_url = ?, skill_focus = ?, skill_focus_set = ?, topic = ?, notes = ?, cohort = ?
       WHERE id = ? AND institution_id = ?`,
      [
        nextName,
        nextCode,
        nextProgram,
        nextTutor,
        nextDay,
        nextTime,
        nextDate || null,
        nextMode,
        nextCapacity,
        nextRoom || null,
        nextMeetingUrl || null,
        nextSkillFocus,
        nextSkillSet,
        nextTopic || null,
        nextNotes || null,
        nextCohort || null,
        id,
        institutionId,
      ]
    );

    const [tutorRows]: any = await pool.query(
      'SELECT email FROM tutors WHERE institution_id = ? AND name = ? LIMIT 1',
      [institutionId, nextTutor]
    );
    const tutorEmail = tutorRows[0]?.email || 'maya@tutor.ush.ac.id';

    await pool.query(
      `UPDATE teacher_classes
       SET class_name = ?, program = ?, schedule_day = ?, schedule_time = ?, mode = ?, capacity = ?, tutor_email = ?, skill_focus = ?, skill_focus_set = ?
       WHERE institution_id = ? AND (class_code = ? OR class_name = ?)`,
      [nextName, nextProgram, nextDay, nextTime, nextMode, nextCapacity, tutorEmail, nextSkillFocus, nextSkillSet, institutionId, nextCode, prev.name]
    );

    await pool.query(
      `UPDATE teaching_schedules
       SET class_name = ?, program = ?, topic = ?, time_slot = ?, day_label = ?, room_platform = ?, meeting_link = ?, tutor_email = ?
       WHERE institution_id = ? AND (class_code = ? OR class_name = ?)`,
      [
        nextName,
        nextProgram,
        nextTopic || `${nextName} Live Session`,
        nextTime,
        nextDay,
        nextRoom || 'Zoom',
        nextMeetingUrl || 'https://zoom.us',
        tutorEmail,
        institutionId,
        nextCode,
        prev.name,
      ]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'CLASSES',
      details: `Updated/rescheduled class '${nextName}' (${nextCode}) to ${nextDay} ${nextTime}`,
      userName: author,
      institutionId,
    });

    return {
      id: String(id),
      classCode: nextCode,
      name: nextName,
      program: nextProgram,
      tutor: nextTutor,
      scheduleDay: nextDay,
      scheduleTime: nextTime,
      scheduleDate: nextDate || '',
      mode: nextMode,
      enrolled: prev.enrolled,
      capacity: nextCapacity,
      status: prev.status,
      room: nextRoom || '',
      meetingUrl: nextMeetingUrl || '',
      skillFocus: nextSkillFocus || 'Grammar',
      topic: nextTopic || '',
      notes: nextNotes || '',
      cohort: nextCohort || '',
    };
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
