import express, { Router } from 'express';
import { fileController, MAX_VIDEO_BYTES } from '../controllers/fileController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';

const router = Router();

// Authorised by its signed ?token=, so it sits before the header-based guards.
router.get('/:id/stream', fileController.stream);

router.use(optionalAuth);
router.use(guardRoles('student', 'tutor', 'admin', 'program_manager', 'superadmin'));

// Only staff uploading materials may send a video-sized body.
const parseUpload = express.raw({ type: '*/*', limit: '25mb' });
const parseMaterialUpload = express.raw({ type: '*/*', limit: MAX_VIDEO_BYTES });

router.post(
  '/upload',
  (req, res, next) => {
    const category = String(req.headers['x-file-category'] || 'materials').toLowerCase();
    const parse = category === 'materials' && req.user?.role !== 'student' ? parseMaterialUpload : parseUpload;
    parse(req, res, next);
  },
  fileController.upload
);

router.get('/:id/stream-url', fileController.streamUrl);

router.get('/:id/download', fileController.download);

export default router;
