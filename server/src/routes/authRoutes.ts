import { Router } from 'express';
import { authController } from '../controllers/authController.ts';
import { validate } from '../middlewares/validate.ts';
import { loginSchema } from '../validators/adminValidators.ts';
import {
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/lmsValidators.ts';
import { authLimiter, authIpLimiter } from '../middlewares/rateLimiter.ts';
import { requireAuth, optionalAuth } from '../middlewares/auth.ts';

const router = Router();

// POST /api/auth/login - Rate limited (per IP & per IP+email) & Zod validated
router.post('/login', authIpLimiter, authLimiter, validate({ body: loginSchema }), authController.login);

// POST /api/auth/refresh - Refresh JWT access token
router.post('/refresh', authLimiter, validate({ body: refreshTokenSchema }), authController.refresh);

// POST /api/auth/forgot-password & /api/auth/reset-password
router.post('/forgot-password', authIpLimiter, authLimiter, validate({ body: forgotPasswordSchema }), authController.forgotPassword);
router.post('/reset-password', authIpLimiter, authLimiter, validate({ body: resetPasswordSchema }), authController.resetPassword);

// POST /api/auth/change-password - Change password for authenticated user
router.post(
  '/change-password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

// GET /api/auth/me - Protected user profile
router.get('/me', requireAuth, authController.getMe);

// POST /api/auth/logout
router.post('/logout', optionalAuth, authController.logout);

export default router;
