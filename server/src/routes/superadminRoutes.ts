import { Router } from 'express';
import { superadminController } from '../controllers/superadminController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import {
  saveSuperadminCollectionSchema,
  createPlatformUserSchema,
  updatePlatformUserSchema,
  issuePasswordResetSchema,
  createPlatformTicketSchema,
  createUnitSchema,
  assignStudentProgramSchema,
  reviewTeacherProposalSchema,
  createLearningContentSchema,
  createExamSectionSchema,
  updateExamSectionSettingsSchema,
  createExamQuestionSchema,
} from '../validators/lmsValidators.ts';

const router = Router();

router.use(optionalAuth);
router.use(guardRoles('superadmin'));

router.get('/state', superadminController.getState);
router.post('/users', validate({ body: createPlatformUserSchema }), superadminController.createPlatformUser);
router.post('/users/reset-password', validate({ body: issuePasswordResetSchema }), superadminController.issuePasswordReset);
router.post('/tickets', validate({ body: createPlatformTicketSchema }), superadminController.createPlatformTicket);
router.put('/collections/:key', validate({ body: saveSuperadminCollectionSchema }), superadminController.saveCollection);
router.post('/system/cache/clear', superadminController.clearSystemCache);
router.post('/system/search/rebuild', superadminController.rebuildSearchIndex);
router.get('/system/search', superadminController.searchIndex);
router.get('/health-metrics', superadminController.getHealthMetrics);
router.get('/security-logs', superadminController.getSecurityLogs);

// Fase 1 PRD: Units, Assign Program to Student, Teacher Proposal Approval
router.get('/units', superadminController.getUnits);
router.post('/units', validate({ body: createUnitSchema }), superadminController.createUnit);
router.delete('/units/:id', superadminController.deleteUnit);

router.get('/student-programs', superadminController.getStudentPrograms);
router.post('/student-programs', validate({ body: assignStudentProgramSchema }), superadminController.assignStudentProgram);
router.delete('/student-programs/:id', superadminController.removeStudentProgram);

router.get('/proposals', superadminController.getProposals);
router.patch('/proposals/:id', validate({ body: reviewTeacherProposalSchema }), superadminController.reviewProposal);

// Fase 2 PRD: Unit-Based Learning Content CMS (Watch & Explore, Gamified, Smartbook)
router.get('/learning-contents', superadminController.getLearningContents);
router.post('/learning-contents', validate({ body: createLearningContentSchema }), superadminController.createLearningContent);
router.delete('/learning-contents/:id', superadminController.deleteLearningContent);

// Fase 3 PRD: Test Sections & 5-Type / 6-Skill Question Engine
router.get('/exam-sections', superadminController.getExamSections);
router.post('/exam-sections', validate({ body: createExamSectionSchema }), superadminController.createExamSection);
router.patch('/exam-sections/:id/settings', validate({ body: updateExamSectionSettingsSchema }), superadminController.updateExamSectionSettings);
router.delete('/exam-sections/:id', superadminController.deleteExamSection);
router.post('/exam-questions', validate({ body: createExamQuestionSchema }), superadminController.createExamQuestion);
router.delete('/exam-questions/:id', superadminController.deleteExamQuestion);

// Program Payments & Course Access ACC
router.get('/payments', superadminController.getPayments);
router.post('/payments', superadminController.createPayment);
router.patch('/payments/:id/approve', superadminController.approvePayment);
router.patch('/payments/:id/reject', superadminController.rejectPayment);

// Payment Methods / Types
router.get('/payment-methods', superadminController.getPaymentMethods);
router.post('/payment-methods', superadminController.createPaymentMethod);
router.patch('/payment-methods/:id/toggle', superadminController.togglePaymentMethod);
router.delete('/payment-methods/:id', superadminController.deletePaymentMethod);

// Currencies catalogue (Superadmin-managed)
router.get('/currencies', superadminController.getCurrencies);
router.post('/currencies', superadminController.createCurrency);

export default router;
