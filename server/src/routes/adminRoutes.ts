import { Router } from 'express';
import { adminController } from '../controllers/adminController.ts';

const router = Router();

// 1. Overview & Programs
router.get('/overview', adminController.getOverview);
router.get('/programs', adminController.getPrograms);
router.post('/programs', adminController.createProgram);

// 2. Courses
router.get('/courses', adminController.getCourses);
router.post('/courses', adminController.createCourse);

// 3. Learners
router.get('/learners', adminController.getLearners);
router.post('/learners', adminController.createLearner);

// 4. Tutors
router.get('/tutors', adminController.getTutors);
router.post('/tutors', adminController.createTutor);

// 5. Classes & Scheduling
router.get('/classes', adminController.getClasses);
router.post('/classes', adminController.createClass);

// 6. Assessments
router.get('/assessments', adminController.getAssessments);
router.post('/assessments', adminController.createAssessment);

// 7. MasterFeedback
router.get('/feedbacks', adminController.getFeedbacks);
router.put('/feedbacks/:id', adminController.updateFeedback);

// 8. SMF Monitoring
router.get('/smf', adminController.getSmfMonitoring);

// 9. Reports & Analytics
router.get('/reports', adminController.getReports);

// 10. Announcements
router.get('/announcements', adminController.getAnnouncements);
router.post('/announcements', adminController.createAnnouncement);

// 11. Settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// 12. Help & Support
router.get('/support', adminController.getSupport);
router.post('/support/tickets', adminController.createSupportTicket);

export default router;
