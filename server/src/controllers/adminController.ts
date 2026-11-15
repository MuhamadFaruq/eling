import { Request, Response } from 'express';
import { pool } from '../config/db.ts';

export const adminController = {
  // --- 1. OVERVIEW & PROGRAMS ---
  async getOverview(req: Request, res: Response) {
    try {
      const [stats]: any = await pool.query('SELECT * FROM admin_stats');
      const [programs]: any = await pool.query('SELECT * FROM programs ORDER BY id ASC');
      const [milestones]: any = await pool.query('SELECT * FROM milestones ORDER BY id ASC');
      const [activities]: any = await pool.query('SELECT * FROM recent_activities ORDER BY id DESC LIMIT 10');

      res.json({
        success: true,
        data: {
          stats: stats.map((s: any) => ({
            id: String(s.id),
            label: s.label,
            value: s.value,
            change: s.change_text,
            isPositive: Boolean(s.is_positive),
            type: s.type,
          })),
          programs: programs.map((p: any) => ({
            id: String(p.id),
            code: p.code,
            name: p.name,
            period: p.period,
            learners: p.learners,
            status: p.status,
            progress: p.progress,
            tag: p.tag,
            badgeBg: p.badge_bg,
            description: p.description,
          })),
          milestones: milestones.map((m: any) => ({
            id: String(m.id),
            month: m.month,
            day: m.day,
            title: m.title,
            program: m.program,
            time: m.time,
            color: m.color,
            status: m.status,
          })),
          activities: activities.map((a: any) => ({
            id: String(a.id),
            title: a.title,
            subtitle: a.subtitle,
            time: a.time,
            type: a.type,
          })),
        },
      });
    } catch (err: any) {
      console.error('[adminController.getOverview]', err);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async getPrograms(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM programs ORDER BY id ASC');
      res.json({ success: true, data: rows });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createProgram(req: Request, res: Response) {
    try {
      const { code, name, period, learners, status, progress, tag, badgeBg, description } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code || 'NEW', name, period, learners || 0, status || 'Active', progress || 0, tag, badgeBg || 'emerald', description]
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 2. COURSES & CONTENT ---
  async getCourses(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM courses ORDER BY updated_order ASC, id ASC');
      const courses = rows.map((c: any) => ({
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
      res.json({ success: true, data: courses });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createCourse(req: Request, res: Response) {
    try {
      const { title, category, categoryKey, categoryColor, program, description, unitsCount, materialsCount, status, thumbnail } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO courses (title, category, category_key, category_color, program, description, units_count, materials_count, progress, status, thumbnail)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [title, category, categoryKey || 'general', categoryColor || 'blue', program, description, unitsCount || 0, materialsCount || 0, status || 'Draft', thumbnail || '/image/hero_laptop.jpg']
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 3. LEARNERS ---
  async getLearners(req: Request, res: Response) {
    try {
      const { search, program, status } = req.query;
      let query = 'SELECT * FROM learners WHERE 1=1';
      const params: any[] = [];

      if (search) {
        query += ' AND (name LIKE ? OR email LIKE ? OR learner_id LIKE ?)';
        const term = `%${search}%`;
        params.push(term, term, term);
      }
      if (program && program !== 'All') {
        query += ' AND program = ?';
        params.push(program);
      }
      if (status && status !== 'All') {
        query += ' AND status = ?';
        params.push(status);
      }

      query += ' ORDER BY id ASC';
      const [rows]: any = await pool.query(query, params);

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

      res.json({ success: true, data: learners });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createLearner(req: Request, res: Response) {
    try {
      const { learnerId, name, email, avatar, program, className, status } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO learners (learner_id, name, email, avatar, program, class_name, progress, attendance, avg_score, status, join_date)
         VALUES (?, ?, ?, ?, ?, ?, 0, 100, 0, ?, CURDATE())`,
        [learnerId || `USH24-${Math.floor(100 + Math.random() * 900)}`, name, email, avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', program, className, status || 'Active']
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 4. TUTORS ---
  async getTutors(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM tutors ORDER BY id ASC');
      const tutors = rows.map((t: any) => ({
        id: String(t.id),
        tutorId: t.tutor_id,
        name: t.name,
        email: t.email,
        avatar: t.avatar,
        phone: t.phone,
        specialization: t.specialization,
        assignedClasses: t.assigned_classes,
        activeLearners: t.active_learners,
        rating: Number(t.rating),
        hoursTaught: t.hours_taught,
        status: t.status,
      }));
      res.json({ success: true, data: tutors });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createTutor(req: Request, res: Response) {
    try {
      const { tutorId, name, email, avatar, phone, specialization, status } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO tutors (tutor_id, name, email, avatar, phone, specialization, assigned_classes, active_learners, rating, hours_taught, status)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0, 5.0, 0, ?)`,
        [tutorId || `TUT-${Math.floor(100 + Math.random() * 900)}`, name, email, avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', phone, specialization, status || 'Active']
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 5. CLASSES & SCHEDULING ---
  async getClasses(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM classes ORDER BY id ASC');
      const classes = rows.map((c: any) => ({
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
      res.json({ success: true, data: classes });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createClass(req: Request, res: Response) {
    try {
      const { name, program, tutor, tutorAvatar, scheduleDay, scheduleTime, mode, capacity, room } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO classes (name, program, tutor, tutor_avatar, schedule_day, schedule_time, mode, enrolled, capacity, status, room)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'Scheduled', ?)`,
        [name, program, tutor, tutorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', scheduleDay, scheduleTime, mode || 'Online', capacity || 20, room || 'Room 101']
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 6. ASSESSMENTS ---
  async getAssessments(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM assessments ORDER BY id ASC');
      const assessments = rows.map((a: any) => ({
        id: String(a.id),
        title: a.title,
        type: a.type,
        program: a.program,
        className: a.class_name,
        dueDate: a.due_date,
        submissions: a.submissions,
        totalSubmissions: a.total_submissions,
        avgScore: a.avg_score,
        status: a.status,
      }));
      res.json({ success: true, data: assessments });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createAssessment(req: Request, res: Response) {
    try {
      const { title, type, program, className, dueDate, totalSubmissions, status } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO assessments (title, type, program, class_name, due_date, submissions, total_submissions, avg_score, status)
         VALUES (?, ?, ?, ?, ?, 0, ?, NULL, ?)`,
        [title, type || 'Quiz', program, className, dueDate, totalSubmissions || 20, status || 'Scheduled']
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 7. MASTERFEEDBACK ---
  async getFeedbacks(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM feedbacks ORDER BY id ASC');
      const feedbacks = rows.map((f: any) => ({
        id: String(f.id),
        learnerName: f.learner_name,
        learnerId: f.learner_id,
        avatar: f.avatar,
        activityTitle: f.activity_title,
        activityType: f.activity_type,
        programClass: f.program_class,
        submittedAt: f.submitted_at,
        status: f.status,
        score: f.score,
        maxScore: f.max_score,
        feedbackText: f.feedback_text,
      }));
      res.json({ success: true, data: feedbacks });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async updateFeedback(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, score, feedbackText } = req.body;
      await pool.query(
        `UPDATE feedbacks SET status = ?, score = ?, feedback_text = ? WHERE id = ?`,
        [status, score, feedbackText, id]
      );
      res.json({ success: true, message: 'Feedback updated successfully' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 8. SMF MONITORING ---
  async getSmfMonitoring(req: Request, res: Response) {
    try {
      const [dimensions]: any = await pool.query('SELECT * FROM smf_dimensions');
      const [phases]: any = await pool.query('SELECT * FROM smf_phases');
      const [metrics]: any = await pool.query('SELECT * FROM smf_metrics');

      res.json({
        success: true,
        data: {
          metrics,
          dimensions: dimensions.map((d: any) => ({
            id: String(d.id),
            code: d.code,
            name: d.name,
            score: Number(d.score),
            maxScore: Number(d.max_score),
            change: d.change_text,
            isPositive: Boolean(d.is_positive),
            clarity: Number(d.item_clarity),
            consistency: Number(d.item_consistency),
            usefulness: Number(d.item_usefulness),
            fairness: Number(d.item_fairness),
          })),
          phases: phases.map((p: any) => ({
            phaseName: p.phase_name,
            completionRate: p.completion_rate,
            avgScore: p.avg_score,
          })),
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 9. REPORTS & ANALYTICS ---
  async getReports(req: Request, res: Response) {
    try {
      const [topClasses]: any = await pool.query('SELECT * FROM top_classes ORDER BY rank_no ASC');
      res.json({
        success: true,
        data: {
          topClasses: topClasses.map((t: any) => ({
            rank: t.rank_no,
            className: t.class_name,
            program: t.program,
            learners: t.learners_count,
            completionRate: t.completion_rate,
            avgScore: t.avg_score,
            engagement: t.engagement,
          })),
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 10. ANNOUNCEMENTS ---
  async getAnnouncements(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM announcements ORDER BY id DESC');
      const announcements = rows.map((a: any) => ({
        id: String(a.id),
        title: a.title,
        content: a.content,
        audience: a.audience,
        type: a.type,
        status: a.status,
        publishDate: a.publish_date,
        viewsCount: a.views_count,
      }));
      res.json({ success: true, data: announcements });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createAnnouncement(req: Request, res: Response) {
    try {
      const { title, content, audience, type, status, publishDate } = req.body;
      const [result]: any = await pool.query(
        `INSERT INTO announcements (title, content, audience, type, status, publish_date, views_count)
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [title, content, audience || 'All Users', type || 'General', status || 'Published', publishDate || new Date().toLocaleString()]
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 11. SETTINGS ---
  async getSettings(req: Request, res: Response) {
    try {
      const [rows]: any = await pool.query('SELECT * FROM institution_profile LIMIT 1');
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Settings not found' });
      }
      const s = rows[0];
      res.json({
        success: true,
        data: {
          institutionName: s.institution_name,
          institutionType: s.institution_type,
          address: s.address,
          website: s.website,
          contactEmail: s.contact_email,
          contactPhone: s.contact_phone,
          description: s.description,
          logoUrl: s.logo_url,
          platformName: s.platform_name,
          primaryColor: s.primary_color,
          secondaryColor: s.secondary_color,
          accentColor: s.accent_color,
          contactPersonName: s.contact_person_name,
          contactPersonEmail: s.contact_person_email,
          contactPersonPosition: s.contact_person_position,
          contactPersonPhone: s.contact_person_phone,
          language: s.language,
          timezone: s.timezone,
          dateFormat: s.date_format,
          timeFormat: s.time_format,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async updateSettings(req: Request, res: Response) {
    try {
      const b = req.body;
      await pool.query(
        `UPDATE institution_profile SET
          institution_name = ?, institution_type = ?, address = ?, website = ?,
          contact_email = ?, contact_phone = ?, description = ?,
          platform_name = ?, primary_color = ?, secondary_color = ?, accent_color = ?,
          contact_person_name = ?, contact_person_email = ?, contact_person_position = ?, contact_person_phone = ?,
          language = ?, timezone = ?, date_format = ?, time_format = ?
         WHERE id = 1`,
        [
          b.institutionName, b.institutionType, b.address, b.website,
          b.contactEmail, b.contactPhone, b.description,
          b.platformName, b.primaryColor, b.secondaryColor, b.accentColor,
          b.contactPersonName, b.contactPersonEmail, b.contactPersonPosition, b.contactPersonPhone,
          b.language, b.timezone, b.dateFormat, b.timeFormat,
        ]
      );
      res.json({ success: true, message: 'Settings updated successfully' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // --- 12. HELP & SUPPORT ---
  async getSupport(req: Request, res: Response) {
    try {
      const [tickets]: any = await pool.query('SELECT * FROM support_tickets ORDER BY id DESC');
      const [articles]: any = await pool.query('SELECT * FROM articles ORDER BY reads_count DESC');

      res.json({
        success: true,
        data: {
          tickets: tickets.map((t: any) => ({
            id: String(t.id),
            ticketId: t.ticket_id,
            subject: t.subject,
            status: t.status,
            lastUpdated: t.last_updated,
            category: t.category,
            priority: t.priority,
          })),
          articles: articles.map((a: any) => ({
            id: String(a.id),
            title: a.title,
            category: a.category,
            readsCount: a.reads_count,
          })),
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async createSupportTicket(req: Request, res: Response) {
    try {
      const { subject, category, priority } = req.body;
      const ticketId = `#ELW-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date().toLocaleString();
      const [result]: any = await pool.query(
        `INSERT INTO support_tickets (ticket_id, subject, status, last_updated, category, priority)
         VALUES (?, ?, 'Open', ?, ?, ?)`,
        [ticketId, subject, now, category || 'General', priority || 'Medium']
      );
      res.status(201).json({ success: true, data: { id: result.insertId, ticketId, subject, status: 'Open', lastUpdated: now, category, priority } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
