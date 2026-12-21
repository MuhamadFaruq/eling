import { Router } from 'express';
import { teacherController } from '../controllers/teacherController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import {
  updateClassProgressSchema,
  gradeSubmissionSchema,
  createTeacherFeedbackSchema,
  createMaterialSchema,
  createTeacherProposalSchema,
  createStudentGroupSchema,
  createTeacherAnnouncementSchema,
  updateTeacherAnnouncementSchema,
} from '../validators/lmsValidators.ts';

const router = Router();

router.use(optionalAuth);
router.use(guardRoles('tutor', 'admin', 'superadmin'));

router.get('/dashboard', teacherController.getDashboard);

router.get('/classes', teacherController.getClasses);
router.patch('/classes/:id/progress', validate({ body: updateClassProgressSchema }), teacherController.updateClassProgress);

router.get('/schedules', teacherController.getSchedules);

router.get('/submissions', teacherController.getSubmissions);
router.get('/rubrics', teacherController.getRubrics);
router.put('/submissions/:id/grade', validate({ body: gradeSubmissionSchema }), teacherController.gradeSubmission);
router.post('/submissions/:id/ai-draft', teacherController.generateAiFeedbackDraft);

// Fase 4 PRD: Teacher Student Groups Management
router.get('/groups', teacherController.getGroups);
router.post('/groups', validate({ body: createStudentGroupSchema }), teacherController.createGroup);
router.delete('/groups/:id', teacherController.deleteGroup);

router.get('/feedbacks', teacherController.getFeedbacks);
router.post('/feedbacks', validate({ body: createTeacherFeedbackSchema }), teacherController.createFeedback);

router.get('/students', teacherController.getStudents);
router.get('/skill-progress', teacherController.getSkillProgress);

router.get('/materials', teacherController.getMaterials);
router.post('/materials', validate({ body: createMaterialSchema }), teacherController.createMaterial);
router.post('/materials/:id/download', teacherController.trackMaterialDownload);

// Fase 1 PRD: Teacher Proposals to Superadmin
router.get('/proposals', teacherController.getProposals);
router.post('/proposals', validate({ body: createTeacherProposalSchema }), teacherController.createProposal);

router.get('/attendance', teacherController.getAttendance);
router.post('/attendance', teacherController.saveAttendance);
router.get('/discussions', teacherController.getDiscussions);
router.post('/discussions', teacherController.createDiscussion);

// Teacher Class-Scoped Announcements & Campus Notices
router.get('/announcements/unread-count', teacherController.getAnnouncementUnreadCount);
router.get('/announcements', teacherController.getAnnouncements);
router.post('/announcements', validate({ body: createTeacherAnnouncementSchema }), teacherController.createAnnouncement);
router.put('/announcements/:id', validate({ body: updateTeacherAnnouncementSchema }), teacherController.updateAnnouncement);
router.delete('/announcements/:id', teacherController.deleteAnnouncement);
router.post('/announcements/:id/read', teacherController.markAnnouncementRead);

// 1-on-1 Student Mentoring Booking Requests
router.get('/bookings', teacherController.getBookings);
router.patch('/bookings/:id/status', teacherController.updateBookingStatus);

export default router;
