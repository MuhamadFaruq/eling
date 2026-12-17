import { Router } from 'express';
import authRoutes from './authRoutes.ts';
import adminRoutes from './adminRoutes.ts';
import teacherRoutes from './teacherRoutes.ts';
import studentRoutes from './studentRoutes.ts';
import superadminRoutes from './superadminRoutes.ts';
import fileRoutes from './fileRoutes.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { superadminController } from '../controllers/superadminController.ts';
import { enforceMaintenanceMode } from '../middlewares/maintenanceMode.ts';
import { reportCertificateService } from '../services/reportCertificateService.ts';

const router = Router();

// Mount modules
router.use('/auth', authRoutes);
router.use('/admin', enforceMaintenanceMode, adminRoutes);
router.use('/teacher', enforceMaintenanceMode, teacherRoutes);
router.use('/student', enforceMaintenanceMode, studentRoutes);
router.use('/superadmin', superadminRoutes);
router.use('/files', fileRoutes);
router.get('/catalog/categories', superadminController.getCatalogCategories);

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
