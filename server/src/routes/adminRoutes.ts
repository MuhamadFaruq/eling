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
  updateClassSchema,
  createAssessmentSchema,
  createAnnouncementSchema,
  createProgramSchema,
  bulkAssignLearnersSchema,
  createTutorSchema,
  createFeedbackSchema,
  updateFeedbackSchema,
  updateSettingsSchema,
  createAdminTicketSchema,
  updateStatusSchema,
  inviteAdminUserSchema,
  createRecurringRuleSchema,
  createSmfInterventionSchema,
  createAcademicEventSchema,
  createZoomScheduleSchema,
  createReportDownloadSchema,
} from '../validators/adminValidators.ts';

const router = Router();
const adminGuard = guardRoles('admin', 'program_manager', 'superadmin');
const superadminOnlyGuard = guardRoles('superadmin');
const staffGuard = guardRoles('tutor', 'admin', 'program_manager', 'superadmin');

// Apply optionalAuth so user information is available if provided in Bearer token
router.use(optionalAuth);

// 1. Overview & Programs (Admin can view; only Superadmin mutates curriculum structure per PRD)
router.get('/overview', adminGuard, adminController.getOverview);
router.get('/programs', adminGuard, adminController.getPrograms);
router.get('/currencies', adminGuard, adminController.getCurrencies);
router.post('/programs', superadminOnlyGuard, validate({ body: createProgramSchema }), adminController.createProgram);
router.put('/programs/:id', superadminOnlyGuard, adminController.updateProgram);
router.delete('/programs/:id', superadminOnlyGuard, adminController.deleteProgram);

// 2. Courses (Admin can view; only Superadmin creates/modifies/deletes main course structure per PRD)
router.get('/courses', adminGuard, adminController.getCourses);
router.post('/courses', superadminOnlyGuard, validate({ body: createCourseSchema }), adminController.createCourse);
router.patch('/courses/:id/status', superadminOnlyGuard, validate({ body: updateStatusSchema }), adminController.updateCourseStatus);
router.delete('/courses/:id', superadminOnlyGuard, adminController.deleteCourse);

// 3. Learners (CRUD + Pagination + Filters + CSV Export)
router.get('/learners', adminGuard, validate({ query: learnerQuerySchema }), adminController.getLearners);
router.get('/learners/export/csv', adminGuard, adminController.exportLearnersCsv);
router.post('/learners', adminGuard, validate({ body: createLearnerSchema }), adminController.createLearner);
router.put('/learners/:id', adminGuard, validate({ body: updateLearnerSchema }), adminController.updateLearner);
router.delete('/learners/:id', adminGuard, adminController.deleteLearner);
router.post('/learners/bulk-assign', adminGuard, validate({ body: bulkAssignLearnersSchema }), adminController.bulkAssignLearners);

// 4. Tutors (Admin can view tutors for scheduling; only Superadmin creates, modifies, assigns, or removes tutors)
router.get('/tutors', adminGuard, adminController.getTutors);
router.post('/tutors', superadminOnlyGuard, validate({ body: createTutorSchema }), adminController.createTutor);
router.patch('/tutors/:id/status', superadminOnlyGuard, validate({ body: updateStatusSchema }), adminController.updateTutorStatus);
router.post('/tutors/:id/assign-class', superadminOnlyGuard, adminController.assignTutorToClass);
router.delete('/tutors/:id', superadminOnlyGuard, adminController.deleteTutor);

// 5. Classes & Scheduling
router.get('/classes', adminGuard, adminController.getClasses);
router.get('/classes/options', adminGuard, adminController.getClassSchedulingOptions);
router.post('/classes', adminGuard, validate({ body: createClassSchema }), adminController.createClass);
router.put('/classes/:id', adminGuard, validate({ body: updateClassSchema }), adminController.updateClass);
router.patch('/classes/:id/status', adminGuard, validate({ body: updateStatusSchema }), adminController.updateClassStatus);
router.delete('/classes/:id', adminGuard, adminController.deleteClass);
router.get('/classes/recurring', adminGuard, adminController.getRecurringRules);
router.post('/classes/recurring', adminGuard, validate({ body: createRecurringRuleSchema }), adminController.createRecurringRule);
router.patch('/classes/recurring/:id/toggle', adminGuard, adminController.toggleRecurringRule);

// 6. Assessments (Admin can view results/reports; only Superadmin mutates assessment structure per PRD)
router.get('/assessments', adminGuard, adminController.getAssessments);
router.post('/assessments', superadminOnlyGuard, validate({ body: createAssessmentSchema }), adminController.createAssessment);
router.patch('/assessments/:id/status', superadminOnlyGuard, validate({ body: updateStatusSchema }), adminController.updateAssessmentStatus);
router.delete('/assessments/:id', superadminOnlyGuard, adminController.deleteAssessment);

// 7. MasterFeedback
router.get('/feedbacks', adminGuard, adminController.getFeedbacks);
router.post('/feedbacks', adminGuard, validate({ body: createFeedbackSchema }), adminController.createFeedback);
router.put('/feedbacks/:id', adminGuard, validate({ body: updateFeedbackSchema }), adminController.updateFeedback);
router.delete('/feedbacks/:id', adminGuard, adminController.deleteFeedback);

// 8. SMF Monitoring (Shared read access for staff/tutors; live MOELAS/FUSPOEL/OSEL-OSE aggregator)
router.get('/smf', staffGuard, adminController.getSmfMonitoring);
router.get('/smf/live', staffGuard, adminController.getSmfLive);
router.post('/smf/interventions', adminGuard, validate({ body: createSmfInterventionSchema }), adminController.createSmfIntervention);

// 9. Reports, academic calendar, and Zoom schedules
router.get('/reports', adminGuard, adminController.getReports);
router.get('/grade-reports', adminGuard, adminController.getGradeReports);
router.get('/grade-reports/export', adminGuard, adminController.exportGradeReports);
router.get('/analytics-summary', adminGuard, adminController.getAnalyticsSummary);
router.get('/report-downloads', adminGuard, adminController.getReportDownloads);
router.post(
  '/report-downloads',
  adminGuard,
  validate({ body: createReportDownloadSchema }),
  adminController.createReportDownload
);
router.get('/academic-calendar', adminGuard, adminController.getAcademicCalendar);
router.post('/academic-calendar', adminGuard, validate({ body: createAcademicEventSchema }), adminController.createAcademicEvent);
router.delete('/academic-calendar/:id', adminGuard, adminController.deleteAcademicEvent);
router.get('/zoom-schedules', adminGuard, adminController.getZoomSchedules);
router.post('/zoom-schedules', adminGuard, validate({ body: createZoomScheduleSchema }), adminController.createZoomSchedule);
router.delete('/zoom-schedules/:id', adminGuard, adminController.deleteZoomSchedule);

// 10. Announcements (Shared read access for tutors/educators; write restricted to admin roles)
router.get('/announcements', staffGuard, adminController.getAnnouncements);
router.post('/announcements', adminGuard, validate({ body: createAnnouncementSchema }), adminController.createAnnouncement);
router.patch('/announcements/:id/status', adminGuard, validate({ body: updateStatusSchema }), adminController.updateAnnouncementStatus);
router.delete('/announcements/:id', adminGuard, adminController.deleteAnnouncement);

// 11. Settings & Admin Team Users
router.get('/settings', adminGuard, adminController.getSettings);
router.put('/settings', adminGuard, validate({ body: updateSettingsSchema }), adminController.updateSettings);
router.get('/users', adminGuard, adminController.getAdminUsers);
router.post('/users', adminGuard, validate({ body: inviteAdminUserSchema }), adminController.inviteAdminUser);

// 12. Audit Logs
router.get('/audit-logs', adminGuard, adminController.getAuditLogs);

// 13. Help & Support (Shared with tutors/educators)
router.get('/support', staffGuard, adminController.getSupport);
router.post('/support/tickets', staffGuard, validate({ body: createAdminTicketSchema }), adminController.createSupportTicket);

// 14. Payment Status & Class/Cohort Payment Submission
router.get('/payments', adminGuard, adminController.getPayments);
router.post('/payments', adminGuard, adminController.submitPayment);
router.patch('/payments/:id/proof', adminGuard, adminController.updatePaymentProof);

// 15. Bulk Import Learners (Excel/CSV) & Reset Password
router.post('/learners/bulk-import', adminGuard, adminController.bulkImportLearners);
router.post('/learners/reset-password', adminGuard, adminController.resetLearnerPassword);

// 16. Institution Class Names CRUD
router.get('/institution-classes', adminGuard, adminController.getInstitutionClasses);
router.post('/institution-classes', adminGuard, adminController.createInstitutionClass);
router.put('/institution-classes/:id', adminGuard, adminController.updateInstitutionClass);
router.delete('/institution-classes/:id', adminGuard, adminController.deleteInstitutionClass);

export default router;
