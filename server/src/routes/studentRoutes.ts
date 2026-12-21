import { Router } from 'express';
import { studentController } from '../controllers/studentController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import {
  updateStepProgressSchema,
  submitAssignmentSchema,
  saveQuizAttemptSchema,
  createStudentTicketSchema,
  createStudentLogbookSchema,
  createLiveClassProofSchema,
  recordEtalksActivitySchema,
  createStudentGoalSchema,
  sendAiChatSchema,
  updateUnitContentProgressSchema,
  saveExamAnswersSchema,
  answerAdaptiveQuestionSchema,
} from '../validators/lmsValidators.ts';

const router = Router();

router.use(optionalAuth);
router.use(guardRoles('student', 'admin', 'superadmin'));

router.get('/dashboard', studentController.getDashboard);
router.get('/calendar', studentController.getCalendar);
router.get('/calendar/export.ics', studentController.exportCalendarIcs);
router.get('/progress', studentController.getProgress);
router.post('/goals', validate({ body: createStudentGoalSchema }), studentController.createGoal);
router.get('/learnspace', studentController.getLearnSpace);
router.put('/learnspace/content-progress/:contentId', validate({ body: updateUnitContentProgressSchema }), studentController.updateUnitContentProgress);
router.get('/ai-chat', studentController.getAiChats);
router.post('/ai-chat', validate({ body: sendAiChatSchema }), studentController.sendAiChat);

router.get('/learning-progress', studentController.getLearningProgress);
router.put('/learning-progress/:stepId', validate({ body: updateStepProgressSchema }), studentController.updateStepProgress);

router.get('/submissions', studentController.getSubmissions);
router.post('/submissions', validate({ body: submitAssignmentSchema }), studentController.submitAssignment);

router.get('/quiz/:quizKey', studentController.getQuizProgress);
router.put('/quiz/:quizKey', validate({ body: saveQuizAttemptSchema }), studentController.saveQuizProgress);

// Fase 3 PRD: Interactive Exam Runner (Start Attempt, Auto-Save Draft, Submit, & 6-Skill Progress)
router.get('/exams', studentController.getExams);
router.post('/exams/:sectionId/start', studentController.startExam);
router.put('/exams/:sectionId/draft', validate({ body: saveExamAnswersSchema }), studentController.saveExamDraft);
router.post('/exams/:sectionId/adaptive-answer', validate({ body: answerAdaptiveQuestionSchema }), studentController.answerAdaptiveQuestion);
router.post('/exams/:sectionId/submit', validate({ body: saveExamAnswersSchema }), studentController.submitExam);
router.get('/skill-progress', studentController.getSkillProgress);

router.get('/feedbacks', studentController.getFeedbacks);
router.get('/announcements/unread-count', studentController.getAnnouncementUnreadCount);
router.get('/announcements', studentController.getAnnouncements);
router.post('/announcements/read-all', studentController.markAllAnnouncementsRead);
router.post('/announcements/:id/read', studentController.markAnnouncementRead);
router.get('/smf-surveys', studentController.getSmfSurveys);
router.post('/smf-surveys', studentController.submitSmfSurvey);
router.get('/smf-requirements', studentController.getSmfRequirements);
router.get('/logbooks', studentController.getLogbooks);
router.post('/logbooks', validate({ body: createStudentLogbookSchema }), studentController.createLogbook);
router.get('/live-proofs', studentController.getLiveClassProofs);
router.post('/live-proofs', validate({ body: createLiveClassProofSchema }), studentController.createLiveClassProof);
router.get('/etalks/activity', studentController.getEtalksActivities);
router.post('/etalks/activity', validate({ body: recordEtalksActivitySchema }), studentController.recordEtalksActivity);
router.get('/credentials', studentController.getCredentials);
router.post('/credentials/self-issue', studentController.selfIssueCredential);
router.get('/attendance', studentController.getAttendance);
router.get('/discussions', studentController.getDiscussions);
router.post('/discussions', studentController.createDiscussion);
router.get('/support-tickets', studentController.getSupportTickets);
router.post('/support-tickets', validate({ body: createStudentTicketSchema }), studentController.createSupportTicket);
router.get('/gamified', studentController.getGamifiedStats);
router.post('/gamified/score', studentController.saveGamifiedScore);
router.get('/tutor-bookings', studentController.getTutorBookings);
router.post('/tutor-bookings', studentController.createTutorBooking);
router.get('/peer-evaluations', studentController.getPeerEvaluations);
router.post('/peer-evaluations', studentController.submitPeerEvaluation);

export default router;
