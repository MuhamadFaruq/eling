import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

function signAccessToken(user: any) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      institutionId: user.institution_id,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as any }
  );
}

function signRefreshToken(userId: number) {
  return jwt.sign(
    { id: userId, type: 'refresh' },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as any }
  );
}

export const authService = {
  async login(email: string, pass: string, ipAddress = '127.0.0.1') {
    const [rows]: any = await pool.query(
      `SELECT id, name, email, password_hash, role, avatar_url, institution_id, is_active FROM users WHERE email = ? LIMIT 1`,
      [email]
    );

    if (rows.length === 0) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const user = rows[0];

    if (!user.is_active) {
      throw ApiError.forbidden('Your account has been deactivated. Please contact the administrator.');
    }

    const isMatch = await bcrypt.compare(pass, user.password_hash);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user.id);

    await auditService.record({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'LOGIN',
      resource: 'AUTH',
      details: `User logged in from ${ipAddress}`,
      ipAddress,
    });

    return {
      token,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatar_url,
        institutionId: user.institution_id,
      },
    };
  },

  async refresh(refreshToken: string) {
    let decoded: any;
    try {
      decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token. Please log in again.');
    }

    if (!decoded || decoded.type !== 'refresh' || !decoded.id) {
      throw ApiError.unauthorized('Invalid refresh token payload.');
    }

    const [rows]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, institution_id, is_active FROM users WHERE id = ? LIMIT 1`,
      [decoded.id]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      throw ApiError.unauthorized('Account is inactive or no longer exists.');
    }

    const user = rows[0];
    const token = signAccessToken(user);

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatar_url,
        institutionId: user.institution_id,
      },
    };
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const [rows]: any = await pool.query(
      `SELECT id, name, role, password_hash FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );
    if (rows.length === 0) {
      throw ApiError.notFound('User not found');
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      throw ApiError.unauthorized('Current password is incorrect');
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);

    await auditService.record({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'UPDATE',
      resource: 'AUTH',
      details: 'Password changed securely by user',
    });

    return { updated: true };
  },

  async getMe(userId: number) {
    const [rows]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, phone, institution_id, created_at, last_login_at FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) {
      throw ApiError.notFound('User not found');
    }

    return rows[0];
  },
};
