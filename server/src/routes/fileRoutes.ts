import { Router } from 'express';
import { fileController } from '../controllers/fileController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';

const router = Router();

// Authorised by its signed ?token=, so it sits before the header-based guards.
router.get('/:id/stream', fileController.stream);

router.use(optionalAuth);
router.use(guardRoles('student', 'tutor', 'teacher', 'admin', 'program_manager', 'superadmin'));

// Streamed directly to disk inside fileController.upload to avoid buffering up to 100 MB in RAM.
router.post('/upload', fileController.upload);

router.get('/:id/stream-url', fileController.streamUrl);

router.get('/:id/download', fileController.download);

export default router;
