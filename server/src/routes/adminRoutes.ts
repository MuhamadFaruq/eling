import { Router } from 'express';
import { adminController } from '../controllers/adminController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import {
  createLearnerSchema,
  updateLearnerSchema,
  learnerQuerySchema,
  createCourseSchema,
  createClassSchema,
  createAssessmentSchema,
  createAnnouncementSchema,
} from '../validators/adminValidators.ts';

const router = Router();

// Apply optionalAuth so user information is available if provided in Bearer token
router.use(optionalAuth);
router.use(guardRoles('admin', 'program_manager', 'superadmin'));

// 1. Overview & Programs
router.get('/overview', adminController.getOverview);
router.get('/programs', adminController.getPrograms);
router.post('/programs', adminController.createProgram);

// 2. Courses
router.get('/courses', adminController.getCourses);
router.post('/courses', validate({ body: createCourseSchema }), adminController.createCourse);

// 3. Learners (CRUD + Pagination + Filters + CSV Export)
router.get('/learners', validate({ query: learnerQuerySchema }), adminController.getLearners);
router.get('/learners/export/csv', adminController.exportLearnersCsv);
router.post('/learners', validate({ body: createLearnerSchema }), adminController.createLearner);
router.put('/learners/:id', validate({ body: updateLearnerSchema }), adminController.updateLearner);
router.delete('/learners/:id', adminController.deleteLearner);
router.post('/learners/bulk-assign', adminController.bulkAssignLearners);

// 4. Tutors
router.get('/tutors', adminController.getTutors);
router.post('/tutors', adminController.createTutor);

// 5. Classes & Scheduling
router.get('/classes', adminController.getClasses);
router.post('/classes', validate({ body: createClassSchema }), adminController.createClass);
router.delete('/classes/:id', adminController.deleteClass);

// 6. Assessments
router.get('/assessments', adminController.getAssessments);
router.post('/assessments', validate({ body: createAssessmentSchema }), adminController.createAssessment);

// 7. MasterFeedback
router.get('/feedbacks', adminController.getFeedbacks);
router.post('/feedbacks', adminController.createFeedback);
router.put('/feedbacks/:id', adminController.updateFeedback);

// 8. SMF Monitoring
router.get('/smf', adminController.getSmfMonitoring);

// 9. Reports & Analytics
router.get('/reports', adminController.getReports);

// 10. Announcements
router.get('/announcements', adminController.getAnnouncements);
router.post('/announcements', validate({ body: createAnnouncementSchema }), adminController.createAnnouncement);
router.delete('/announcements/:id', adminController.deleteAnnouncement);

// 11. Settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// 12. Audit Logs
router.get('/audit-logs', adminController.getAuditLogs);

// 13. Help & Support
router.get('/support', adminController.getSupport);
router.post('/support/tickets', adminController.createSupportTicket);

export default router;
