import { Router } from 'express';
import { z } from 'zod';
import authRoutes from './authRoutes.ts';
import adminRoutes from './adminRoutes.ts';
import teacherRoutes from './teacherRoutes.ts';
import studentRoutes from './studentRoutes.ts';
import superadminRoutes from './superadminRoutes.ts';
import fileRoutes from './fileRoutes.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { superadminController } from '../controllers/superadminController.ts';
import { enforceMaintenanceMode } from '../middlewares/maintenanceMode.ts';
import { authIpLimiter } from '../middlewares/rateLimiter.ts';
import { reportCertificateService } from '../services/reportCertificateService.ts';
import { auditService } from '../services/auditService.ts';
import { pool } from '../config/db.ts';

const partnershipInquirySchema = z.object({
  organizationName: z.string().trim().min(2, 'Institution or company name is required').max(180),
  email: z.string().trim().email('Valid official email is required').max(180),
  organizationType: z.string().trim().min(2).max(100).default('University / Higher Education'),
  phone: z.string().trim().max(50).optional().default(''),
  notes: z.string().trim().max(1500).optional().default(''),
});

const router = Router();

// Mount modules
router.use('/auth', authRoutes);
router.use('/admin', enforceMaintenanceMode, adminRoutes);
router.use('/teacher', enforceMaintenanceMode, teacherRoutes);
router.use('/student', enforceMaintenanceMode, studentRoutes);
router.use('/superadmin', superadminRoutes);
router.use('/files', fileRoutes);
router.get('/catalog/categories', superadminController.getCatalogCategories);

// Public Partnership Inquiry (Persisted into Superadmin Helpdesk & Audit Logs)
router.post('/public/partnership-inquiry', authIpLimiter, async (req, res, next) => {
  try {
    const parsed = partnershipInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid partnership inquiry payload.',
      });
      return;
    }

    const { organizationName, email, organizationType, phone, notes } = parsed.data;
    const ticketId = `PARTNER-${Date.now().toString().slice(-6)}`;
    const subject = `Partnership Inquiry: ${organizationName} (${organizationType})`;
    const description = [
      `Organization: ${organizationName}`,
      `Category: ${organizationType}`,
      `Official Email: ${email}`,
      phone ? `Phone / WhatsApp: ${phone}` : null,
      notes ? `Notes: ${notes}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    await pool.query(
      `INSERT INTO support_tickets
         (ticket_id, subject, status, last_updated, category, priority, created_by_email, description, institution_id)
       VALUES (?, ?, 'Open', 'Just now', 'Institution Setup', 'High', ?, ?, 1)`,
      [ticketId, subject.slice(0, 255), email, description]
    );

    await auditService.record({
      action: 'CREATE',
      resource: 'PARTNERSHIP_INQUIRY',
      details: `Public partnership inquiry ${ticketId} from ${organizationName} (${email})`,
      userName: organizationName,
      userRole: 'public',
      ipAddress: req.ip || '127.0.0.1',
      institutionId: 1,
    });

    res.status(201).json(
      ApiResponse.created(
        { ticketId, organizationName, email, organizationType },
        'Partnership inquiry submitted successfully'
      )
    );
  } catch (err) {
    next(err);
  }
});

// Public Certificate & Raport Verification (QR Code / Credential ID lookup)
router.get('/public/verify/:code', async (req, res, next) => {
  try {
    const record = await reportCertificateService.verifyByCode(String(req.params.code || ''));
    if (!record) {
      res.status(404).json({
        success: false,
        message: 'Credential not found. Please check the verification code or certificate number.',
      });
      return;
    }
    res.json(ApiResponse.ok(record, 'Credential verification result'));
  } catch (err) {
    next(err);
  }
});

// Interactive API Documentation endpoint
router.get('/docs', (req, res) => {
  res.json(ApiResponse.ok({
    title: 'Elingways Digital English Village REST API',
    version: '2.0.0-enterprise',
    institution: 'Universitas Sugeng Hartono (USH)',
    architecture: 'Express + TypeScript + MySQL (XAMPP)',
    authStrategy: 'JWT Bearer Authentication (Role-Based Access Control)',
    modules: [
      { prefix: '/api/auth', description: 'Authentication & Session (Login, Refresh, Change Password, Me, Logout)' },
      { prefix: '/api/admin/overview', description: 'Real-time aggregated KPIs & program timelines' },
      { prefix: '/api/admin/learners', description: 'Learner management, pagination, search, sorting & CSV export' },
      { prefix: '/api/admin/tutors', description: 'Tutor management, specialization & teaching hours' },
      { prefix: '/api/admin/classes', description: 'Timetable scheduling, room booking & capacity tracking' },
      { prefix: '/api/admin/courses', description: 'Course management, syllabus units & materials' },
      { prefix: '/api/admin/assessments', description: 'Quizzes, speaking assignments, rubrics & grading' },
      { prefix: '/api/admin/feedbacks', description: 'MasterFeedback workflow, scoring & personalized notes' },
      { prefix: '/api/admin/smf', description: 'Standardized Monitoring Framework (MOELAS, FUSPOEL, OSEL-OSE)' },
      { prefix: '/api/admin/reports', description: 'Analytics, class rankings & progress telemetry' },
      { prefix: '/api/admin/announcements', description: 'Targeted announcements & push notifications' },
      { prefix: '/api/admin/settings', description: 'Institution profile, branding color palette & timezone' },
      { prefix: '/api/admin/audit-logs', description: 'System audit trail & administrative action logs' },
      { prefix: '/api/admin/support', description: 'Helpdesk ticketing & knowledge base articles' },
      { prefix: '/api/teacher/*', description: 'Educator dashboard, classes, schedules, grading, MasterFeedback, student roster & materials' },
      { prefix: '/api/student/*', description: 'Student dashboard, learning path progress, assignment submissions, quiz progress & feedbacks' },
      { prefix: '/api/superadmin/*', description: 'Global institutions, users, catalogue, content, assessments, tickets, settings & system metrics' },
      { prefix: '/api/files/*', description: 'Secure binary file upload (magic-byte validated) & authenticated attachment download' },
    ],
  }, 'Elingways API Specification & Capabilities'));
});

export default router;
