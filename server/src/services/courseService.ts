import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

export const courseService = {
  async getAllCourses() {
    const [rows]: any = await pool.query('SELECT * FROM courses ORDER BY updated_order ASC, id ASC');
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

  async createCourse(data: any, author = 'Admin') {
    const [result]: any = await pool.query(
      `INSERT INTO courses (title, category, category_key, category_color, program, description, units_count, materials_count, progress, status, thumbnail)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        data.title,
        data.category,
        data.categoryKey || 'general',
        data.categoryColor || 'blue',
        data.program,
        data.description,
        data.unitsCount || 0,
        data.materialsCount || 0,
        data.status || 'Draft',
        data.thumbnail || '/image/hero_laptop.webp',
      ]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'COURSES',
      details: `Created course: ${data.title}`,
      userName: author,
    });

    return { id: result.insertId, ...data };
  },
};
