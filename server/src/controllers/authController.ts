import { Request, Response } from 'express';
import { authService } from '../services/authService.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';

export const authController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const result = await authService.login(email, password, ip);
    res.json(ApiResponse.ok(result, 'Authentication successful'));
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    const result = await authService.refresh(refreshToken);
    res.json(ApiResponse.ok(result, 'Access token refreshed'));
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    const result = await authService.changePassword(req.user!.id, currentPassword, newPassword);
    res.json(ApiResponse.ok(result, 'Password updated successfully'));
  }),

  getMe: asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getMe(req.user!.id);
    res.json(ApiResponse.ok(user, 'User profile retrieved'));
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined;
    const result = await authService.logout(req.user?.id, refreshToken);
    res.json(ApiResponse.ok(result, 'Logged out successfully'));
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const result = await authService.forgotPassword(req.body.email, ip);
    res.json(ApiResponse.ok(result, 'Password reset instructions generated'));
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const { token, newPassword } = req.body;
    const result = await authService.resetPassword(token, newPassword, ip);
    res.json(ApiResponse.ok(result, 'Password has been reset successfully'));
  }),
};
