import { Router } from 'express';
import { superadminController } from '../controllers/superadminController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import {
  saveSuperadminCollectionSchema,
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
router.put('/collections/:key', validate({ body: saveSuperadminCollectionSchema }), superadminController.saveCollection);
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

export default router;
