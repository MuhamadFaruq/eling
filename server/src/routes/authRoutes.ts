import { Router } from 'express';
import { authController } from '../controllers/authController.ts';
import { validate } from '../middlewares/validate.ts';
import { loginSchema } from '../validators/adminValidators.ts';
import { authLimiter } from '../middlewares/rateLimiter.ts';
import { requireAuth } from '../middlewares/auth.ts';

const router = Router();

// POST /api/auth/login - Rate limited & Zod validated
router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);

// GET /api/auth/me - Protected user profile
router.get('/me', requireAuth, authController.getMe);

// POST /api/auth/logout
router.post('/logout', authController.logout);

export default router;
