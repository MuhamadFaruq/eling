import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';
import { loadInstitutionDirectory } from './learnerService.ts';

export type AnnouncementStatusValue = 'Published' | 'Scheduled' | 'Draft' | 'Archived';

const VALID_STATUSES: AnnouncementStatusValue[] = ['Published', 'Scheduled', 'Draft', 'Archived'];

function formatDateLabel(raw?: string | null): string {
  const clean = String(raw || '').trim();
  if (!clean) {
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  return clean;
}

function toMysqlDateTime(dt: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

export function parseScheduledAt(
  publishDate?: string | null,
  publishTime?: string | null,
  explicitScheduledAt?: string | null
): string | null {
  const explicit = String(explicitScheduledAt || '').trim();
  if (explicit) {
    const parsed = new Date(explicit);
    if (!Number.isNaN(parsed.getTime())) {
      return toMysqlDateTime(parsed);
    }
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(explicit)) {
      return explicit.replace('T', ' ').slice(0, 19).padEnd(19, ':00');
    }
  }

  const rawDate = String(publishDate || '').trim();
  if (!rawDate) return null;
  const rawTime = String(publishTime || '09:00').trim();
  const timeMatch = rawTime.match(/^(\d{1,2}):(\d{2})/);
  const hh = timeMatch ? Math.min(23, Math.max(0, Number(timeMatch[1]))) : 9;
  const mm = timeMatch ? Math.min(59, Math.max(0, Number(timeMatch[2]))) : 0;

  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [y, m, d] = rawDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d, hh, mm, 0);
    if (!Number.isNaN(dt.getTime())) return toMysqlDateTime(dt);
  }

  const parsedDate = new Date(rawDate);
  if (!Number.isNaN(parsedDate.getTime())) {
    parsedDate.setHours(hh, mm, 0, 0);
    return toMysqlDateTime(parsedDate);
  }
  return null;
}

function cleanOptionalTarget(val: unknown, ignoreLabels: string[]): string | null {
  const clean = String(val || '').trim();
  if (!clean) return null;
  if (ignoreLabels.some((lbl) => lbl.toLowerCase() === clean.toLowerCase())) {
    return null;
  }
  return clean;
}

function normalizeAudienceInput(raw: unknown): string {
  const clean = String(raw || '').trim();
  if (!clean) return 'All Users';
  const lower = clean.toLowerCase();
  if (lower === 'learners' || lower === 'students') return 'All Learners';
  if (lower === 'tutors' || lower === 'teachers') return 'All Tutors';
  return clean;
}

function mapAnnouncementRow(
  a: any,
  nameMap: Map<number, string>,
  readSet?: Set<number>
) {
  const id = Number(a.id);
  const instId = Number(a.institution_id || 1) || 1;
  const scheduledAtIso = a.scheduled_at
    ? new Date(a.scheduled_at).toISOString()
    : null;
  return {
    id: String(id),
    title: a.title,
    content: a.content || '',
    audience: a.audience || 'All Users',
    type: a.type || 'General',
    status: a.status || 'Published',
    publishDate: a.publish_date || (a.created_at ? formatDateLabel(String(a.created_at).slice(0, 10)) : ''),
    publishTime: a.publish_time || '09:00',
    scheduledAt: scheduledAtIso,
    targetProgram: a.target_program || null,
    targetClass: a.target_class || null,
    isPinned: Boolean(Number(a.is_pinned || 0)),
    authorName: a.author_name || 'Admin',
    authorUserId: a.author_user_id ? Number(a.author_user_id) : null,
    viewsCount: Number(a.views_count || 0),
    createdAt: a.created_at ? new Date(a.created_at).toISOString() : null,
    institutionId: instId,
    institutionName: nameMap.get(instId) || `Campus #${instId}`,
    ...(readSet ? { isRead: readSet.has(id) } : {}),
  };
}

export const announcementService = {
  /**
   * Automatically promotes Scheduled announcements whose scheduled_at <= NOW() to Published.
   * Keeps scheduled broadcasting accurate without requiring a separate cron worker.
   */
  async promoteDueScheduled(scopedInstitutionId?: number): Promise<void> {
    const nowStr = toMysqlDateTime(new Date());
    if (scopedInstitutionId !== undefined) {
      await pool.query(
        `UPDATE announcements
         SET status = 'Published'
         WHERE status = 'Scheduled'
           AND scheduled_at IS NOT NULL
           AND scheduled_at <= ?
           AND COALESCE(institution_id, 1) = ?`,
        [nowStr, scopedInstitutionId]
      );
      return;
    }
    await pool.query(
      `UPDATE announcements
       SET status = 'Published'
       WHERE status = 'Scheduled'
         AND scheduled_at IS NOT NULL
         AND scheduled_at <= ?`,
      [nowStr]
    );
  },

  async listForStaff(opts: {
    role: string;
    userId?: number;
    scopedInstitutionId?: number;
  }) {
    const { role, userId, scopedInstitutionId } = opts;
    const isTeacherOnly = role === 'teacher' || role === 'tutor';

    await this.promoteDueScheduled(scopedInstitutionId);

    const { nameMap, campuses } = await loadInstitutionDirectory();

    let rows: any[];
    if (isTeacherOnly) {
      const inst = scopedInstitutionId ?? 1;
      const [teacherRows]: any = await pool.query(
        `SELECT *
         FROM announcements
         WHERE COALESCE(institution_id, 1) = ?
           AND status = 'Published'
           AND (
             LOWER(COALESCE(audience, '')) LIKE '%all users%'
             OR LOWER(COALESCE(audience, '')) = 'all'
             OR LOWER(COALESCE(audience, '')) LIKE '%tutor%'
             OR LOWER(COALESCE(audience, '')) LIKE '%teacher%'
           )
         ORDER BY is_pinned DESC, id DESC
         LIMIT 200`,
        [inst]
      );
      rows = teacherRows;
    } else if (scopedInstitutionId !== undefined) {
      const [scopedRows]: any = await pool.query(
        `SELECT *
         FROM announcements
         WHERE COALESCE(institution_id, 1) = ?
         ORDER BY is_pinned DESC, id DESC
         LIMIT 250`,
        [scopedInstitutionId]
      );
      rows = scopedRows;
    } else {
      const [allRows]: any = await pool.query(
        `SELECT *
         FROM announcements
         ORDER BY is_pinned DESC, id DESC
         LIMIT 350`
      );
      rows = allRows;
    }

    let readSet: Set<number> | undefined;
    if (userId && rows.length > 0) {
      const ids = rows.map((r) => Number(r.id)).filter((n) => Number.isFinite(n));
      if (ids.length > 0) {
        const [readRows]: any = await pool.query(
          'SELECT announcement_id FROM announcement_reads WHERE user_id = ? AND announcement_id IN (?)',
          [userId, ids]
        );
        readSet = new Set(readRows.map((r: any) => Number(r.announcement_id)));
      } else {
        readSet = new Set();
      }
    }

    return {
      announcements: rows.map((a) => mapAnnouncementRow(a, nameMap, readSet)),
      meta: {
        campuses,
        readOnly: isTeacherOnly,
      },
    };
  },

  async create(
    data: any,
    authorName: string,
    reqRole: string,
    institutionId: number,
    authorUserId?: number
  ) {
    const cleanTitle = String(data.title || '').trim();
    const cleanContent = String(data.content || '').trim() || cleanTitle;
    if (cleanTitle.length < 2) {
      throw ApiError.badRequest('Announcement title must be at least 2 characters.');
    }

    const audience = normalizeAudienceInput(data.audience);
    const type = String(data.type || 'General').trim() || 'General';
    const rawStatus = String(data.status || 'Published').trim() as AnnouncementStatusValue;
    const status: AnnouncementStatusValue = VALID_STATUSES.includes(rawStatus)
      ? rawStatus
      : 'Published';
    const publishDate = formatDateLabel(data.publishDate);
    const publishTime = String(data.publishTime || '09:00').trim() || '09:00';
    const scheduledAt =
      status === 'Scheduled'
        ? parseScheduledAt(data.publishDate, publishTime, data.scheduledAt)
        : parseScheduledAt(data.publishDate, publishTime, data.scheduledAt);
    const targetProgram = cleanOptionalTarget(data.targetProgram, ['All Programs', 'All']);
    const targetClass = cleanOptionalTarget(data.targetClass, ['All Classes', 'All']);
    const isPinned = data.isPinned ? 1 : 0;

    const { nameMap, campuses } = await loadInstitutionDirectory();
    const wantsAllCampuses =
      reqRole === 'superadmin' && Boolean(data.broadcastAllCampuses);

    if (wantsAllCampuses) {
      const targetInstIds =
        campuses.length > 0 ? campuses.map((c) => c.id) : [institutionId || 1];
      const conn = await pool.getConnection();
      const createdRows: any[] = [];
      try {
        await conn.beginTransaction();
        for (const instId of targetInstIds) {
          const [ins]: any = await conn.query(
            `INSERT INTO announcements
               (title, content, audience, type, status, publish_date, publish_time, scheduled_at, target_program, target_class, is_pinned, author_name, author_user_id, views_count, institution_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
            [
              cleanTitle,
              cleanContent,
              audience,
              type,
              status,
              publishDate,
              publishTime,
              scheduledAt,
              targetProgram,
              targetClass,
              isPinned,
              authorName,
              authorUserId ?? null,
              instId,
            ]
          );
          createdRows.push({
            id: String(ins.insertId),
            title: cleanTitle,
            content: cleanContent,
            audience,
            type,
            status,
            publishDate,
            publishTime,
            scheduledAt,
            targetProgram,
            targetClass,
            isPinned: Boolean(isPinned),
            authorName,
            viewsCount: 0,
            institutionId: instId,
            institutionName: nameMap.get(instId) || `Campus #${instId}`,
          });
        }
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }

      await auditService.record({
        action: 'CREATE',
        resource: 'ANNOUNCEMENTS',
        details: `Broadcast platform-wide announcement '${cleanTitle}' to ${targetInstIds.length} campus(es) (${audience})`,
        userName: authorName,
        institutionId: targetInstIds[0] || 1,
      });

      return {
        ...createdRows[0],
        broadcastAllCampuses: true,
        createdCount: createdRows.length,
        institutionIds: targetInstIds,
        announcements: createdRows,
      };
    }

    const [result]: any = await pool.query(
      `INSERT INTO announcements
         (title, content, audience, type, status, publish_date, publish_time, scheduled_at, target_program, target_class, is_pinned, author_name, author_user_id, views_count, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        cleanTitle,
        cleanContent,
        audience,
        type,
        status,
        publishDate,
        publishTime,
        scheduledAt,
        targetProgram,
        targetClass,
        isPinned,
        authorName,
        authorUserId ?? null,
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'ANNOUNCEMENTS',
      details: `Published announcement '${cleanTitle}' to ${audience}${
        targetClass ? ` (class: ${targetClass})` : targetProgram ? ` (program: ${targetProgram})` : ''
      }`,
      userName: authorName,
      institutionId,
    });

    return {
      id: String(result.insertId),
      title: cleanTitle,
      content: cleanContent,
      audience,
      type,
      status,
      publishDate,
      publishTime,
      scheduledAt,
      targetProgram,
      targetClass,
      isPinned: Boolean(isPinned),
      authorName,
      viewsCount: 0,
      institutionId,
      institutionName: nameMap.get(institutionId) || `Campus #${institutionId}`,
    };
  },

  async update(
    id: string,
    data: any,
    authorName: string,
    isSuperadmin: boolean,
    resolvedInstitutionId: number,
    hasExplicitInstitution: boolean
  ) {
    let institutionId = resolvedInstitutionId;
    if (isSuperadmin && !hasExplicitInstitution) {
      const [found]: any = await pool.query(
        'SELECT COALESCE(institution_id, 1) AS institution_id FROM announcements WHERE id = ? LIMIT 1',
        [id]
      );
      if (found[0]) institutionId = Number(found[0].institution_id || 1);
    }

    const [existingRows]: any = await pool.query(
      'SELECT * FROM announcements WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [id, institutionId]
    );
    if (existingRows.length === 0) {
      throw ApiError.notFound('Announcement not found in this institution.');
    }
    const prev = existingRows[0];

    const fields: string[] = [];
    const values: any[] = [];

    if (data.title !== undefined) {
      const cleanTitle = String(data.title || '').trim();
      if (cleanTitle.length < 2) {
        throw ApiError.badRequest('Announcement title must be at least 2 characters.');
      }
      fields.push('title = ?');
      values.push(cleanTitle);
    }
    if (data.content !== undefined) {
      const cleanContent = String(data.content || '').trim();
      if (!cleanContent) {
        throw ApiError.badRequest('Announcement content cannot be empty.');
      }
      fields.push('content = ?');
      values.push(cleanContent);
    }
    if (data.audience !== undefined) {
      fields.push('audience = ?');
      values.push(normalizeAudienceInput(data.audience));
    }
    if (data.type !== undefined) {
      fields.push('type = ?');
      values.push(String(data.type || 'General').trim() || 'General');
    }
    if (data.status !== undefined) {
      if (!VALID_STATUSES.includes(data.status)) {
        throw ApiError.badRequest('Invalid announcement status.');
      }
      fields.push('status = ?');
      values.push(data.status);
    }
    const nextPublishDate =
      data.publishDate !== undefined ? formatDateLabel(data.publishDate) : prev.publish_date;
    const nextPublishTime =
      data.publishTime !== undefined
        ? String(data.publishTime || '09:00').trim() || '09:00'
        : prev.publish_time || '09:00';

    if (data.publishDate !== undefined) {
      fields.push('publish_date = ?');
      values.push(nextPublishDate);
    }
    if (data.publishTime !== undefined) {
      fields.push('publish_time = ?');
      values.push(nextPublishTime);
    }
    if (
      data.scheduledAt !== undefined ||
      data.publishDate !== undefined ||
      data.publishTime !== undefined ||
      data.status === 'Scheduled'
    ) {
      const parsedSched = parseScheduledAt(
        data.publishDate !== undefined ? data.publishDate : prev.publish_date,
        nextPublishTime,
        data.scheduledAt
      );
      fields.push('scheduled_at = ?');
      values.push(parsedSched);
    }
    if (data.targetProgram !== undefined) {
      fields.push('target_program = ?');
      values.push(cleanOptionalTarget(data.targetProgram, ['All Programs', 'All']));
    }
    if (data.targetClass !== undefined) {
      fields.push('target_class = ?');
      values.push(cleanOptionalTarget(data.targetClass, ['All Classes', 'All']));
    }
    if (data.isPinned !== undefined) {
      fields.push('is_pinned = ?');
      values.push(data.isPinned ? 1 : 0);
    }

    if (fields.length === 0) {
      throw ApiError.badRequest('No fields provided to update.');
    }

    values.push(id, institutionId);
    await pool.query(
      `UPDATE announcements SET ${fields.join(', ')} WHERE id = ? AND COALESCE(institution_id, 1) = ?`,
      values
    );

    const [updatedRows]: any = await pool.query(
      'SELECT * FROM announcements WHERE id = ? LIMIT 1',
      [id]
    );
    const { nameMap } = await loadInstitutionDirectory();

    await auditService.record({
      action: 'UPDATE',
      resource: 'ANNOUNCEMENTS',
      details: `Updated announcement ID ${id}`,
      userName: authorName,
      institutionId,
    });

    return mapAnnouncementRow(updatedRows[0], nameMap);
  },

  async updateStatus(
    id: string,
    status: string,
    authorName: string,
    isSuperadmin: boolean,
    resolvedInstitutionId: number,
    hasExplicitInstitution: boolean
  ) {
    if (!VALID_STATUSES.includes(status as AnnouncementStatusValue)) {
      throw ApiError.badRequest('Status must be Published, Scheduled, Draft, or Archived.');
    }
    let institutionId = resolvedInstitutionId;
    if (isSuperadmin && !hasExplicitInstitution) {
      const [found]: any = await pool.query(
        'SELECT COALESCE(institution_id, 1) AS institution_id FROM announcements WHERE id = ? LIMIT 1',
        [id]
      );
      if (found[0]) institutionId = Number(found[0].institution_id || 1);
    }

    const [result]: any = await pool.query(
      'UPDATE announcements SET status = ? WHERE id = ? AND COALESCE(institution_id, 1) = ?',
      [status, id, institutionId]
    );
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Announcement not found in this institution.');
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'ANNOUNCEMENTS',
      details: `Updated announcement ID ${id} status to ${status}`,
      userName: authorName,
      institutionId,
    });

    return { id: String(id), status, institutionId };
  },

  async remove(
    id: string,
    authorName: string,
    isSuperadmin: boolean,
    resolvedInstitutionId: number,
    hasExplicitInstitution: boolean
  ) {
    let institutionId = resolvedInstitutionId;
    if (isSuperadmin && !hasExplicitInstitution) {
      const [found]: any = await pool.query(
        'SELECT COALESCE(institution_id, 1) AS institution_id FROM announcements WHERE id = ? LIMIT 1',
        [id]
      );
      if (found[0]) institutionId = Number(found[0].institution_id || 1);
    }

    const [result]: any = await pool.query(
      'DELETE FROM announcements WHERE id = ? AND COALESCE(institution_id, 1) = ?',
      [id, institutionId]
    );
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Announcement not found in this institution.');
    }
    await pool.query('DELETE FROM announcement_reads WHERE announcement_id = ?', [id]);

    await auditService.record({
      action: 'DELETE',
      resource: 'ANNOUNCEMENTS',
      details: `Deleted announcement ID ${id}`,
      userName: authorName,
      institutionId,
    });

    return { id: String(id), institutionId };
  },

  async bulkAction(
    ids: (string | number)[],
    action: 'publish' | 'archive' | 'draft' | 'delete',
    authorName: string,
    scopedInstitutionId?: number
  ) {
    const uniqueIds = Array.from(
      new Set((ids || []).map((v) => Number(v)).filter((n) => Number.isFinite(n) && n > 0))
    );
    if (uniqueIds.length === 0) {
      throw ApiError.badRequest('At least one announcement ID is required.');
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [existing]: any =
        scopedInstitutionId !== undefined
          ? await conn.query(
              'SELECT id, COALESCE(institution_id, 1) AS institution_id FROM announcements WHERE id IN (?) AND COALESCE(institution_id, 1) = ? FOR UPDATE',
              [uniqueIds, scopedInstitutionId]
            )
          : await conn.query(
              'SELECT id, COALESCE(institution_id, 1) AS institution_id FROM announcements WHERE id IN (?) FOR UPDATE',
              [uniqueIds]
            );

      if (existing.length === 0) {
        throw ApiError.notFound('Selected announcements were not found in this scope.');
      }
      if (existing.length < uniqueIds.length) {
        throw ApiError.badRequest(
          'Some selected announcements do not exist or belong to another institution.'
        );
      }

      const matchedIds = existing.map((r: any) => Number(r.id));
      if (action === 'delete') {
        await conn.query('DELETE FROM announcement_reads WHERE announcement_id IN (?)', [matchedIds]);
        await conn.query('DELETE FROM announcements WHERE id IN (?)', [matchedIds]);
      } else {
        const nextStatus: AnnouncementStatusValue =
          action === 'publish' ? 'Published' : action === 'archive' ? 'Archived' : 'Draft';
        await conn.query('UPDATE announcements SET status = ? WHERE id IN (?)', [
          nextStatus,
          matchedIds,
        ]);
      }

      await conn.commit();

      const auditInst = scopedInstitutionId ?? Number(existing[0]?.institution_id || 1);
      await auditService.record({
        action: action === 'delete' ? 'DELETE' : 'UPDATE',
        resource: 'ANNOUNCEMENTS',
        details: `Bulk ${action} on ${matchedIds.length} announcement(s)`,
        userName: authorName,
        institutionId: auditInst,
      });

      return {
        action,
        affectedCount: matchedIds.length,
        ids: matchedIds.map(String),
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async listForStudent(opts: {
    studentEmail: string;
    userId?: number;
    institutionId: number;
  }) {
    const { studentEmail, userId, institutionId } = opts;

    await this.promoteDueScheduled(institutionId);

    // Resolve the student's active programs & classes in this institution for targeted announcements
    const studentPrograms = new Set<string>();
    const studentClasses = new Set<string>();
    if (studentEmail) {
      const [learnerRows]: any = await pool.query(
        `SELECT program, class_name FROM learners
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = LOWER(?)`,
        [institutionId, studentEmail]
      );
      for (const r of learnerRows) {
        if (r.program) studentPrograms.add(String(r.program).trim().toLowerCase());
        if (r.class_name) studentClasses.add(String(r.class_name).trim().toLowerCase());
      }
      const [tsRows]: any = await pool.query(
        `SELECT program, class_code FROM teacher_students
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = LOWER(?)`,
        [institutionId, studentEmail]
      );
      for (const r of tsRows) {
        if (r.program) studentPrograms.add(String(r.program).trim().toLowerCase());
        if (r.class_code) studentClasses.add(String(r.class_code).trim().toLowerCase());
      }
      // Expand class_code <-> class_name aliases from teacher_classes so tutor broadcasts match either identifier
      if (studentClasses.size > 0) {
        const [aliasRows]: any = await pool.query(
          `SELECT class_code, class_name, program FROM teacher_classes
           WHERE COALESCE(institution_id, 1) = ?`,
          [institutionId]
        );
        for (const row of aliasRows) {
          const code = String(row.class_code || '').trim().toLowerCase();
          const name = String(row.class_name || '').trim().toLowerCase();
          if ((code && studentClasses.has(code)) || (name && studentClasses.has(name))) {
            if (code) studentClasses.add(code);
            if (name) studentClasses.add(name);
            if (row.program) studentPrograms.add(String(row.program).trim().toLowerCase());
          }
        }
      }
    }

    const [rows]: any = await pool.query(
      `SELECT id, title, content, audience, type, status, publish_date, publish_time,
              scheduled_at, target_program, target_class, is_pinned, author_name, views_count, created_at
       FROM announcements
       WHERE COALESCE(institution_id, 1) = ?
         AND status = 'Published'
         AND (
           LOWER(COALESCE(audience, '')) LIKE '%all users%'
           OR LOWER(COALESCE(audience, '')) = 'all'
           OR LOWER(COALESCE(audience, '')) LIKE '%learner%'
           OR LOWER(COALESCE(audience, '')) LIKE '%student%'
         )
       ORDER BY is_pinned DESC, id DESC
       LIMIT 150`,
      [institutionId]
    );

    const visibleRows = rows.filter((row: any) => {
      const tp = String(row.target_program || '').trim().toLowerCase();
      const tc = String(row.target_class || '').trim().toLowerCase();
      if (tp && tp !== 'all programs' && tp !== 'all') {
        if (!studentPrograms.has(tp)) return false;
      }
      if (tc && tc !== 'all classes' && tc !== 'all') {
        if (!studentClasses.has(tc)) return false;
      }
      return true;
    });

    const readSet = new Set<number>();
    if (userId && visibleRows.length > 0) {
      const ids = visibleRows.map((r: any) => Number(r.id));
      const [readRows]: any = await pool.query(
        'SELECT announcement_id FROM announcement_reads WHERE user_id = ? AND announcement_id IN (?)',
        [userId, ids]
      );
      for (const r of readRows) {
        readSet.add(Number(r.announcement_id));
      }
    }

    return visibleRows.map((a: any) => ({
      id: String(a.id),
      title: a.title,
      content: a.content || '',
      audience: a.audience || 'All Learners',
      category: a.type || 'General',
      publishDate:
        a.publish_date ||
        (a.created_at ? formatDateLabel(String(a.created_at).slice(0, 10)) : 'Recent'),
      publishTime: a.publish_time || '09:00',
      targetProgram: a.target_program || null,
      targetClass: a.target_class || null,
      important: Boolean(Number(a.is_pinned || 0)),
      authorName: a.author_name || 'Campus Admin',
      viewsCount: Number(a.views_count || 0),
      isRead: readSet.has(Number(a.id)),
    }));
  },

  async markRead(
    announcementId: number,
    userId: number,
    scopedInstitutionId?: number,
    publishedOnly = false
  ) {
    const conds = ['id = ?'];
    const params: any[] = [announcementId];
    if (scopedInstitutionId !== undefined) {
      conds.push('COALESCE(institution_id, 1) = ?');
      params.push(scopedInstitutionId);
    }
    if (publishedOnly) {
      conds.push("status = 'Published'");
    }
    const [exists]: any = await pool.query(
      `SELECT id FROM announcements WHERE ${conds.join(' AND ')} LIMIT 1`,
      params
    );
    if (exists.length === 0) {
      throw ApiError.notFound('Announcement not found.');
    }

    await pool.query(
      'INSERT IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)',
      [announcementId, userId]
    );

    const [cntRows]: any = await pool.query(
      'SELECT COUNT(*) AS cnt FROM announcement_reads WHERE announcement_id = ?',
      [announcementId]
    );
    const viewsCount = Number(cntRows[0]?.cnt || 0);
    await pool.query('UPDATE announcements SET views_count = ? WHERE id = ?', [
      viewsCount,
      announcementId,
    ]);

    return { id: String(announcementId), isRead: true, viewsCount };
  },

  async markAllRead(
    announcementIds: number[],
    userId: number,
    scopedInstitutionId?: number,
    publishedOnly = false
  ) {
    const uniqueIds = Array.from(
      new Set(announcementIds.filter((n) => Number.isFinite(n) && n > 0))
    );
    if (uniqueIds.length === 0) return { markedCount: 0 };

    const conds = ['id IN (?)'];
    const params: any[] = [uniqueIds];
    if (scopedInstitutionId !== undefined) {
      conds.push('COALESCE(institution_id, 1) = ?');
      params.push(scopedInstitutionId);
    }
    if (publishedOnly) {
      conds.push("status = 'Published'");
    }
    const [validRows]: any = await pool.query(
      `SELECT id FROM announcements WHERE ${conds.join(' AND ')}`,
      params
    );
    const validIds: number[] = validRows.map((r: any) => Number(r.id));
    if (validIds.length === 0) return { markedCount: 0 };

    const valueTuples = validIds.map((aid) => [aid, userId]);
    await pool.query(
      'INSERT IGNORE INTO announcement_reads (announcement_id, user_id) VALUES ?',
      [valueTuples]
    );

    await pool.query(
      `UPDATE announcements a
       SET a.views_count = (
         SELECT COUNT(*) FROM announcement_reads ar WHERE ar.announcement_id = a.id
       )
       WHERE a.id IN (?)`,
      [validIds]
    );

    return { markedCount: validIds.length };
  },

  async listTeacherAssignedClasses(
    tutorEmail: string,
    tutorName: string,
    institutionId: number
  ): Promise<Array<{ classCode: string; className: string; program: string }>> {
    const classMap = new Map<string, { classCode: string; className: string; program: string }>();

    if (tutorEmail) {
      const [tcRows]: any = await pool.query(
        `SELECT class_code, class_name, program
         FROM teacher_classes
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(tutor_email) = LOWER(?)
         ORDER BY id ASC`,
        [institutionId, tutorEmail]
      );
      for (const r of tcRows) {
        const classCode = String(r.class_code || '').trim();
        const className = String(r.class_name || classCode).trim();
        const program = String(r.program || '').trim();
        if (classCode) {
          classMap.set(classCode.toLowerCase(), { classCode, className, program });
        }
      }
    }

    if (tutorName) {
      const [cRows]: any = await pool.query(
        `SELECT class_code, name, program
         FROM classes
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(tutor) = LOWER(?)
         ORDER BY id ASC`,
        [institutionId, tutorName]
      );
      for (const r of cRows) {
        const classCode = String(r.class_code || r.name || '').trim();
        const className = String(r.name || classCode).trim();
        const program = String(r.program || '').trim();
        if (classCode && !classMap.has(classCode.toLowerCase())) {
          classMap.set(classCode.toLowerCase(), { classCode, className, program });
        }
      }
    }

    return Array.from(classMap.values());
  },

  async listForTeacherPortal(opts: {
    userId?: number;
    tutorEmail: string;
    tutorName: string;
    institutionId: number;
  }) {
    const { userId, tutorEmail, tutorName, institutionId } = opts;
    await this.promoteDueScheduled(institutionId);
    const { nameMap } = await loadInstitutionDirectory();

    const assignedClasses = await this.listTeacherAssignedClasses(
      tutorEmail,
      tutorName,
      institutionId
    );

    const [campusRows]: any = await pool.query(
      `SELECT *
       FROM announcements
       WHERE COALESCE(institution_id, 1) = ?
         AND status = 'Published'
         AND (
           LOWER(COALESCE(audience, '')) LIKE '%all users%'
           OR LOWER(COALESCE(audience, '')) = 'all'
           OR LOWER(COALESCE(audience, '')) LIKE '%tutor%'
           OR LOWER(COALESCE(audience, '')) LIKE '%teacher%'
         )
       ORDER BY is_pinned DESC, id DESC
       LIMIT 200`,
      [institutionId]
    );

    const [myRows]: any = userId
      ? await pool.query(
          `SELECT *
           FROM announcements
           WHERE COALESCE(institution_id, 1) = ?
             AND author_user_id = ?
           ORDER BY is_pinned DESC, id DESC
           LIMIT 150`,
          [institutionId, userId]
        )
      : [[]];

    const readSet = new Set<number>();
    if (userId && campusRows.length > 0) {
      const ids = campusRows.map((r: any) => Number(r.id)).filter((n: number) => Number.isFinite(n));
      if (ids.length > 0) {
        const [readRows]: any = await pool.query(
          'SELECT announcement_id FROM announcement_reads WHERE user_id = ? AND announcement_id IN (?)',
          [userId, ids]
        );
        for (const r of readRows) {
          readSet.add(Number(r.announcement_id));
        }
      }
    }

    const campusNotices = campusRows.map((r: any) => mapAnnouncementRow(r, nameMap, readSet));
    const myBroadcasts = myRows.map((r: any) => mapAnnouncementRow(r, nameMap));
    const unreadCount = campusNotices.filter((n: any) => n.isRead === false).length;

    return {
      campusNotices,
      myBroadcasts,
      assignedClasses,
      unreadCount,
    };
  },

  async createForTeacher(opts: {
    data: any;
    userId: number;
    tutorName: string;
    tutorEmail: string;
    institutionId: number;
  }) {
    const { data, userId, tutorName, tutorEmail, institutionId } = opts;
    const cleanTitle = String(data.title || '').trim();
    const cleanContent = String(data.content || '').trim();
    const requestedClass = String(data.targetClass || '').trim();

    if (cleanTitle.length < 2) {
      throw ApiError.badRequest('Announcement title must be at least 2 characters.');
    }
    if (!cleanContent) {
      throw ApiError.badRequest('Announcement message content is required.');
    }
    if (!requestedClass) {
      throw ApiError.badRequest('Target class is required for educator broadcasts.');
    }

    const assignedClasses = await this.listTeacherAssignedClasses(
      tutorEmail,
      tutorName,
      institutionId
    );
    const matchedClass = assignedClasses.find(
      (c) =>
        c.classCode.toLowerCase() === requestedClass.toLowerCase() ||
        c.className.toLowerCase() === requestedClass.toLowerCase()
    );
    if (!matchedClass) {
      throw ApiError.forbidden(
        'You can only broadcast announcements to classes assigned to you.'
      );
    }

    const type = String(data.type || 'Academic').trim() || 'Academic';
    const rawStatus = String(data.status || 'Published').trim() as AnnouncementStatusValue;
    const status: AnnouncementStatusValue =
      rawStatus === 'Scheduled' || rawStatus === 'Draft' ? rawStatus : 'Published';
    const publishDate = formatDateLabel(data.publishDate);
    const publishTime = String(data.publishTime || '09:00').trim() || '09:00';
    const scheduledAt = parseScheduledAt(data.publishDate, publishTime, data.scheduledAt);
    const isPinned = data.isPinned ? 1 : 0;

    const [result]: any = await pool.query(
      `INSERT INTO announcements
         (title, content, audience, type, status, publish_date, publish_time, scheduled_at, target_program, target_class, is_pinned, author_name, author_user_id, views_count, institution_id)
       VALUES (?, ?, 'All Learners', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        cleanTitle,
        cleanContent,
        type,
        status,
        publishDate,
        publishTime,
        scheduledAt,
        matchedClass.program || null,
        matchedClass.classCode,
        isPinned,
        tutorName,
        userId,
        institutionId,
      ]
    );

    await auditService.record({
      userId,
      userName: tutorName,
      userRole: 'tutor',
      action: 'CREATE',
      resource: 'ANNOUNCEMENTS',
      details: `Tutor broadcast '${cleanTitle}' to assigned class ${matchedClass.classCode}`,
      institutionId,
    });

    const { nameMap } = await loadInstitutionDirectory();
    const [inserted]: any = await pool.query(
      'SELECT * FROM announcements WHERE id = ? LIMIT 1',
      [result.insertId]
    );
    return mapAnnouncementRow(inserted[0], nameMap);
  },

  async updateForTeacher(opts: {
    id: string;
    data: any;
    userId: number;
    tutorName: string;
    tutorEmail: string;
    institutionId: number;
  }) {
    const { id, data, userId, tutorName, tutorEmail, institutionId } = opts;
    const [existingRows]: any = await pool.query(
      'SELECT * FROM announcements WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [id, institutionId]
    );
    if (existingRows.length === 0) {
      throw ApiError.notFound('Announcement not found.');
    }
    const prev = existingRows[0];
    if (Number(prev.author_user_id || 0) !== Number(userId)) {
      throw ApiError.forbidden('You can only edit announcements that you created.');
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (data.title !== undefined) {
      const cleanTitle = String(data.title || '').trim();
      if (cleanTitle.length < 2) {
        throw ApiError.badRequest('Announcement title must be at least 2 characters.');
      }
      fields.push('title = ?');
      values.push(cleanTitle);
    }
    if (data.content !== undefined) {
      const cleanContent = String(data.content || '').trim();
      if (!cleanContent) {
        throw ApiError.badRequest('Announcement content cannot be empty.');
      }
      fields.push('content = ?');
      values.push(cleanContent);
    }
    if (data.targetClass !== undefined) {
      const requestedClass = String(data.targetClass || '').trim();
      const assignedClasses = await this.listTeacherAssignedClasses(
        tutorEmail,
        tutorName,
        institutionId
      );
      const matchedClass = assignedClasses.find(
        (c) =>
          c.classCode.toLowerCase() === requestedClass.toLowerCase() ||
          c.className.toLowerCase() === requestedClass.toLowerCase()
      );
      if (!matchedClass) {
        throw ApiError.forbidden(
          'You can only target classes assigned to you.'
        );
      }
      fields.push('target_class = ?', 'target_program = ?');
      values.push(matchedClass.classCode, matchedClass.program || null);
    }
    if (data.type !== undefined) {
      fields.push('type = ?');
      values.push(String(data.type || 'Academic').trim() || 'Academic');
    }
    if (data.status !== undefined) {
      if (!VALID_STATUSES.includes(data.status)) {
        throw ApiError.badRequest('Invalid announcement status.');
      }
      fields.push('status = ?');
      values.push(data.status);
    }
    const nextPublishTime =
      data.publishTime !== undefined
        ? String(data.publishTime || '09:00').trim() || '09:00'
        : prev.publish_time || '09:00';
    if (data.publishDate !== undefined) {
      fields.push('publish_date = ?');
      values.push(formatDateLabel(data.publishDate));
    }
    if (data.publishTime !== undefined) {
      fields.push('publish_time = ?');
      values.push(nextPublishTime);
    }
    if (
      data.scheduledAt !== undefined ||
      data.publishDate !== undefined ||
      data.publishTime !== undefined ||
      data.status === 'Scheduled'
    ) {
      fields.push('scheduled_at = ?');
      values.push(
        parseScheduledAt(
          data.publishDate !== undefined ? data.publishDate : prev.publish_date,
          nextPublishTime,
          data.scheduledAt
        )
      );
    }
    if (data.isPinned !== undefined) {
      fields.push('is_pinned = ?');
      values.push(data.isPinned ? 1 : 0);
    }

    if (fields.length === 0) {
      throw ApiError.badRequest('No fields provided to update.');
    }

    values.push(id, institutionId, userId);
    await pool.query(
      `UPDATE announcements SET ${fields.join(', ')} WHERE id = ? AND COALESCE(institution_id, 1) = ? AND author_user_id = ?`,
      values
    );

    const [updatedRows]: any = await pool.query(
      'SELECT * FROM announcements WHERE id = ? LIMIT 1',
      [id]
    );
    const { nameMap } = await loadInstitutionDirectory();
    await auditService.record({
      userId,
      userName: tutorName,
      userRole: 'tutor',
      action: 'UPDATE',
      resource: 'ANNOUNCEMENTS',
      details: `Tutor updated class announcement ID ${id}`,
      institutionId,
    });
    return mapAnnouncementRow(updatedRows[0], nameMap);
  },

  async removeForTeacher(opts: {
    id: string;
    userId: number;
    tutorName: string;
    institutionId: number;
  }) {
    const { id, userId, tutorName, institutionId } = opts;
    const [existingRows]: any = await pool.query(
      'SELECT id, author_user_id FROM announcements WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [id, institutionId]
    );
    if (existingRows.length === 0) {
      throw ApiError.notFound('Announcement not found.');
    }
    if (Number(existingRows[0].author_user_id || 0) !== Number(userId)) {
      throw ApiError.forbidden('You can only delete announcements that you created.');
    }
    await pool.query(
      'DELETE FROM announcements WHERE id = ? AND COALESCE(institution_id, 1) = ? AND author_user_id = ?',
      [id, institutionId, userId]
    );
    await pool.query('DELETE FROM announcement_reads WHERE announcement_id = ?', [id]);
    await auditService.record({
      userId,
      userName: tutorName,
      userRole: 'tutor',
      action: 'DELETE',
      resource: 'ANNOUNCEMENTS',
      details: `Tutor deleted class announcement ID ${id}`,
      institutionId,
    });
    return { id: String(id), institutionId };
  },

  async getUnreadCountForStudent(opts: {
    studentEmail: string;
    userId?: number;
    institutionId: number;
  }): Promise<number> {
    const visible = await this.listForStudent(opts);
    return visible.filter((item: { isRead: boolean }) => !item.isRead).length;
  },

  async getUnreadCountForTeacher(opts: {
    userId?: number;
    institutionId: number;
  }): Promise<number> {
    const { userId, institutionId } = opts;
    await this.promoteDueScheduled(institutionId);
    const [rows]: any = await pool.query(
      `SELECT id FROM announcements
       WHERE COALESCE(institution_id, 1) = ?
         AND status = 'Published'
         AND (
           LOWER(COALESCE(audience, '')) LIKE '%all users%'
           OR LOWER(COALESCE(audience, '')) = 'all'
           OR LOWER(COALESCE(audience, '')) LIKE '%tutor%'
           OR LOWER(COALESCE(audience, '')) LIKE '%teacher%'
         )
       LIMIT 200`,
      [institutionId]
    );
    if (rows.length === 0) return 0;
    if (!userId) return rows.length;
    const ids = rows.map((r: any) => Number(r.id));
    const [readRows]: any = await pool.query(
      'SELECT COUNT(DISTINCT announcement_id) AS cnt FROM announcement_reads WHERE user_id = ? AND announcement_id IN (?)',
      [userId, ids]
    );
    const readCount = Number(readRows[0]?.cnt || 0);
    return Math.max(0, ids.length - readCount);
  },
};
