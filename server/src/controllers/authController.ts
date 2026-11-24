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

  getMe: asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getMe(req.user!.id);
    res.json(ApiResponse.ok(user, 'User profile retrieved'));
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    res.json(ApiResponse.ok({ loggedOut: true }, 'Logged out successfully'));
  }),
};
