import express, { Router } from 'express';
import { fileController } from '../controllers/fileController.ts';
import { optionalAuth } from '../middlewares/auth.ts';

const router = Router();

router.use(optionalAuth);

router.post(
  '/upload',
  express.raw({ type: '*/*', limit: '25mb' }),
  fileController.upload
);

router.get('/:id/download', fileController.download);

export default router;
