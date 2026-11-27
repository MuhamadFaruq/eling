import { pool } from '../config/db.ts';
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
