import express, { Router } from 'express';
import { fileController } from '../controllers/fileController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';

const router = Router();

router.use(optionalAuth);
router.use(guardRoles('student', 'tutor', 'admin', 'program_manager', 'superadmin'));

router.post(
  '/upload',
  express.raw({ type: '*/*', limit: '25mb' }),
  fileController.upload
);

router.get('/:id/download', fileController.download);

export default router;
