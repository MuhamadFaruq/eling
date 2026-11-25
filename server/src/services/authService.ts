import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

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

    // Update last login
    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        institutionId: user.institution_id,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    // Audit log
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
