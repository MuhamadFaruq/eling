import { Router } from 'express';
import { studentController } from '../controllers/studentController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import {
  updateStepProgressSchema,
  submitAssignmentSchema,
  saveQuizAttemptSchema,
  createStudentTicketSchema,
  createStudentGoalSchema,
  sendAiChatSchema,
  updateUnitContentProgressSchema,
} from '../validators/lmsValidators.ts';

const router = Router();

router.use(optionalAuth);
router.use(guardRoles('student', 'admin', 'superadmin'));

router.get('/dashboard', studentController.getDashboard);
router.get('/calendar', studentController.getCalendar);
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

router.get('/feedbacks', studentController.getFeedbacks);
router.get('/support-tickets', studentController.getSupportTickets);
router.post('/support-tickets', validate({ body: createStudentTicketSchema }), studentController.createSupportTicket);

export default router;
