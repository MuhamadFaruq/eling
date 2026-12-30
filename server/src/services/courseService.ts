import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const courseService = {
  async getAllCourses(institutionId = 1) {
    const [rows]: any = await pool.query(
      'SELECT * FROM courses WHERE institution_id = ? ORDER BY updated_order ASC, id ASC LIMIT 200',
      [institutionId]
    );
    return rows.map((c: any) => ({
      id: String(c.id),
      title: c.title,
      category: c.category,
      categoryKey: c.category_key,
      categoryColor: c.category_color,
      program: c.program,
      description: c.description,
      unitsCount: c.units_count,
      materialsCount: c.materials_count,
      progress: c.progress,
      status: c.status,
      thumbnail: c.thumbnail,
      updatedOrder: c.updated_order,
    }));
  },

  async createCourse(data: any, author = 'Admin', institutionId = 1) {
    const [result]: any = await pool.query(
      `INSERT INTO courses (title, category, category_key, category_color, program, description, units_count, materials_count, progress, status, thumbnail, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [
        data.title,
        data.category,
        data.categoryKey || 'general',
        data.categoryColor || 'blue',
        data.program,
        data.description,
        data.unitsCount || 0,
        data.materialsCount || 0,
        data.status || 'Pending Approval',
        data.thumbnail || '/image/hero_laptop.webp',
        institutionId,
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'COURSES',
      details: `Created course: ${data.title}`,
      userName: author,
      institutionId,
    });

    return { id: result.insertId, ...data };
  },

  async updateCourse(id: string, data: any, author = 'Admin', institutionId = 1) {
    const [existingRows]: any = await pool.query(
      'SELECT * FROM courses WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (!existingRows.length) {
      throw ApiError.notFound('Course not found');
    }
    const existing = existingRows[0];

    const nextTitle = data.title !== undefined ? String(data.title).trim() : existing.title;
    const nextCategory =
      data.category !== undefined ? String(data.category).trim() : existing.category;
    const nextCategoryKey =
      data.categoryKey !== undefined
        ? String(data.categoryKey).trim()
        : data.category !== undefined
          ? nextCategory.toLowerCase().replace(/\s+/g, '-')
          : existing.category_key;
    const nextCategoryColor =
      data.categoryColor !== undefined ? String(data.categoryColor).trim() : existing.category_color;
    const nextProgram =
      data.program !== undefined ? String(data.program).trim() : existing.program;
    const nextDescription =
      data.description !== undefined ? String(data.description).trim() : existing.description;
    const nextUnitsCount =
      data.unitsCount !== undefined ? Number(data.unitsCount) : Number(existing.units_count || 0);
    const nextMaterialsCount =
      data.materialsCount !== undefined
        ? Number(data.materialsCount)
        : Number(existing.materials_count || 0);
    const nextStatus = data.status !== undefined ? data.status : existing.status;
    const nextThumbnail =
      data.thumbnail !== undefined ? data.thumbnail || existing.thumbnail : existing.thumbnail;

    await pool.query(
      `UPDATE courses
       SET title = ?, category = ?, category_key = ?, category_color = ?, program = ?, description = ?,
           units_count = ?, materials_count = ?, status = ?, thumbnail = ?
       WHERE id = ? AND institution_id = ?`,
      [
        nextTitle,
        nextCategory,
        nextCategoryKey,
        nextCategoryColor,
        nextProgram,
        nextDescription,
        nextUnitsCount,
        nextMaterialsCount,
        nextStatus,
        nextThumbnail,
        id,
        institutionId,
      ]
    );

    await auditService.record({
      action: 'UPDATE',
      resource: 'COURSES',
      details: `Updated course #${id}: ${nextTitle}`,
      userName: author,
      institutionId,
    });

    return {
      id: String(id),
      title: nextTitle,
      category: nextCategory,
      categoryKey: nextCategoryKey,
      categoryColor: nextCategoryColor,
      program: nextProgram,
      description: nextDescription,
      unitsCount: nextUnitsCount,
      materialsCount: nextMaterialsCount,
      progress: Number(existing.progress || 0),
      status: nextStatus,
      thumbnail: nextThumbnail,
      updatedOrder: Number(existing.updated_order || 0),
    };
  },

  async getCourseResources(institutionId = 1) {
    const [[unitRows], [contentRows], [assessmentRows], [lsuRows]]: any = await Promise.all([
      pool
        .query(
          `SELECT u.id, u.unit_number, u.title, u.skill_focus, c.title AS course_title, c.program
           FROM units u
           LEFT JOIN courses c ON c.id = u.course_id
           WHERE COALESCE(u.institution_id, 1) = ?
           ORDER BY u.course_id ASC, u.unit_number ASC
           LIMIT 100`,
          [institutionId]
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT id, program_code, unit_number, unit_title, content_type, title, video_url, audio_url, ppt_url, duration_label, status, created_at
           FROM learning_contents
           WHERE COALESCE(institution_id, 1) = ?
           ORDER BY id DESC
           LIMIT 100`,
          [institutionId]
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT id, title, type, program, class_name, status
           FROM assessments
           WHERE COALESCE(institution_id, 1) = ?
           ORDER BY id DESC
           LIMIT 100`,
          [institutionId]
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT id, program_code, course_title, unit_number, unit_title, cefr_level, status,
                  watch_json, gamified_json, smartbook_json
           FROM learnspace_units
           WHERE institution_id = ? OR institution_id = 1
           ORDER BY unit_number ASC, id DESC
           LIMIT 100`,
          [institutionId]
        )
        .catch(() => [[]]),
    ]);

    const parseArrLen = (raw: any): number => {
      if (!raw) return 0;
      try {
        const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return Array.isArray(arr) ? arr.length : 0;
      } catch {
        return 0;
      }
    };

    const lsuMappedUnits = ((lsuRows as any[]) || []).map((u) => {
      const totalItems =
        parseArrLen(u.watch_json) + parseArrLen(u.gamified_json) + parseArrLen(u.smartbook_json);
      return {
        id: `lsu-${u.id}`,
        title: `Unit ${u.unit_number}: ${u.unit_title}`,
        course: String(
          u.course_title || (u.program_code ? `${u.program_code} Program` : 'General Course')
        ),
        duration: String(u.cefr_level || '3 Modes (Watch · Game · SmartBook)'),
        materialsCount: Math.max(1, totalItems),
        status: u.status === 'Draft' ? ('Draft' as const) : ('Published' as const),
      };
    });

    const lsuTitleKeys = new Set(lsuMappedUnits.map((u) => u.title.trim().toLowerCase()));

    const legacyUnits = (unitRows as any[])
      .map((u) => ({
        id: `unit-${u.id}`,
        title: `Unit ${u.unit_number}: ${u.title}`,
        course: String(u.course_title || u.program || 'General Course'),
        duration: String(u.skill_focus || 'Core Skill'),
        materialsCount: (contentRows as any[]).filter(
          (c) => Number(c.unit_number) === Number(u.unit_number)
        ).length,
        status: 'Published' as const,
      }))
      .filter((u) => !lsuTitleKeys.has(u.title.trim().toLowerCase()));

    const learningUnits = [...lsuMappedUnits, ...legacyUnits];

    // If units table is empty, derive unique units from learning_contents so tab is immediately useful
    if (learningUnits.length === 0 && (contentRows as any[]).length > 0) {
      const unitMap = new Map<string, any>();
      for (const c of contentRows as any[]) {
        const key = `${c.program_code}-${c.unit_number}`;
        if (!unitMap.has(key)) {
          unitMap.set(key, {
            id: `lc-unit-${key}`,
            title: `Unit ${c.unit_number}: ${c.unit_title}`,
            course: `${c.program_code} Program`,
            duration: String(c.duration_label || '15 mins'),
            materialsCount: 1,
            status: c.status === 'Draft' ? ('Draft' as const) : ('Published' as const),
          });
        } else {
          unitMap.get(key).materialsCount += 1;
        }
      }
      learningUnits.push(...unitMap.values());
    }

    const materials = (contentRows as any[]).map((c) => {
      const matType: 'Video' | 'PDF' | 'Audio' | 'Presentation' | 'Spreadsheet' =
        c.video_url || c.content_type === 'watch_explore'
          ? 'Video'
          : c.audio_url
            ? 'Audio'
            : c.ppt_url
              ? 'Presentation'
              : 'PDF';
      const dt = c.created_at ? new Date(c.created_at) : null;
      return {
        id: `mat-${c.id}`,
        title: String(c.title || 'Learning Material'),
        type: matType,
        category: `${c.program_code} · Unit ${c.unit_number}`,
        size: String(c.duration_label || 'Interactive'),
        uploadedAt:
          dt && !Number.isNaN(dt.getTime())
            ? dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : 'Synced',
      };
    });

    const mapSkill = (
      raw: unknown
    ): 'Listening' | 'Reading' | 'Grammar' | 'Vocabulary' | 'Writing' => {
      const s = String(raw || '').toLowerCase();
      if (s.includes('listen')) return 'Listening';
      if (s.includes('read')) return 'Reading';
      if (s.includes('writ')) return 'Writing';
      if (s.includes('vocab')) return 'Vocabulary';
      return 'Grammar';
    };

    const questions = (assessmentRows as any[]).map((a) => ({
      id: `qbank-${a.id}`,
      question: `${a.title}${a.class_name ? ` (${a.class_name})` : ''}`,
      skill: mapSkill(`${a.title} ${a.type}`),
      difficulty:
        String(a.type || '').toLowerCase().includes('final') ||
        String(a.title || '').toLowerCase().includes('toefl')
          ? ('Advanced' as const)
          : String(a.type || '').toLowerCase().includes('quiz')
            ? ('Beginner' as const)
            : ('Intermediate' as const),
      program: String(a.program || 'General Program'),
    }));

    return { learningUnits, materials, questions };
  },

  async updateCourseStatus(id: string, status: string, author = 'Admin', institutionId = 1) {
    await pool.query(
      'UPDATE courses SET status = ? WHERE id = ? AND institution_id = ?',
      [status, id, institutionId]
    );
    await auditService.record({
      action: 'UPDATE',
      resource: 'COURSES',
      details: `Updated course ID ${id} status to ${status}`,
      userName: author,
      institutionId,
    });
    return { id, status };
  },

  async deleteCourse(id: string, author = 'Admin', institutionId = 1) {
    await pool.query('DELETE FROM courses WHERE id = ? AND institution_id = ?', [id, institutionId]);
    await auditService.record({
      action: 'DELETE',
      resource: 'COURSES',
      details: `Deleted course ID ${id}`,
      userName: author,
      institutionId,
    });
    return { id, deleted: true };
  },
};
