import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';
import { invalidateTokenVersionCache } from '../middlewares/auth.ts';
import { mailService } from './mailService.ts';

function signAccessToken(user: any) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      institutionId: user.institution_id,
      tokenVersion: Number(user.token_version || 1),
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as any }
  );
}

let lastPruneAt = 0;

async function maybePruneRefreshTokens() {
  const now = Date.now();
  if (now - lastPruneAt < 30 * 60 * 1000) return;
  lastPruneAt = now;
  try {
    await pool.query(
      `DELETE FROM refresh_tokens
       WHERE expires_at < NOW()
          OR (revoked_at IS NOT NULL AND revoked_at < DATE_SUB(NOW(), INTERVAL 1 DAY))
       LIMIT 500`
    );
  } catch {
    // Non-blocking periodic cleanup
  }
}

async function issueRefreshToken(user: any): Promise<string> {
  void maybePruneRefreshTokens();
  const jti = crypto.randomUUID();
  const refreshToken = jwt.sign(
    {
      id: user.id,
      jti,
      tokenVersion: Number(user.token_version || 1),
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as any }
  );

  await pool.query(
    `INSERT INTO refresh_tokens (jti, user_id, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
    [jti, user.id]
  );

  return refreshToken;
}

// Constant dummy bcrypt hash used to equalize response timing when an email does not exist
const DUMMY_BCRYPT_HASH = bcrypt.hashSync('elingway_dummy_timing_guard_secret', 12);

export const authService = {
  async login(email: string, pass: string, ipAddress = '127.0.0.1') {
    const cleanEmail = email.trim().toLowerCase();
    const [rows]: any = await pool.query(
      `SELECT id, name, email, password_hash, role, avatar_url, institution_id, token_version, is_active
       FROM users WHERE email = ? LIMIT 1`,
      [cleanEmail]
    );

    if (rows.length === 0) {
      await bcrypt.compare(pass, DUMMY_BCRYPT_HASH);
      await auditService.record({
        userName: cleanEmail,
        userRole: 'unknown',
        action: 'LOGIN',
        resource: 'AUTH',
        details: `Failed login attempt (unknown email) from ${ipAddress}`,
        ipAddress,
      });
      throw ApiError.unauthorized('Invalid email or password');
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(pass, user.password_hash);
    if (!isMatch) {
      await auditService.record({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'LOGIN',
        resource: 'AUTH',
        details: `Failed login attempt (invalid password) from ${ipAddress}`,
        ipAddress,
        institutionId: Number(user.institution_id || 1),
      });
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (!user.is_active) {
      throw ApiError.forbidden('Your account has been deactivated. Please contact the administrator.');
    }

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

    const token = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user);

    await auditService.record({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'LOGIN',
      resource: 'AUTH',
      details: `User logged in from ${ipAddress}`,
      ipAddress,
      institutionId: Number(user.institution_id || 1),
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

    if (!decoded || decoded.type !== 'refresh' || !decoded.id || !decoded.jti) {
      throw ApiError.unauthorized('Invalid refresh token payload.');
    }

    const [rtRows]: any = await pool.query(
      `SELECT jti, user_id, expires_at, revoked_at FROM refresh_tokens WHERE jti = ? LIMIT 1`,
      [decoded.jti]
    );

    if (
      rtRows.length === 0 ||
      rtRows[0].revoked_at !== null ||
      new Date(rtRows[0].expires_at).getTime() <= Date.now()
    ) {
      throw ApiError.unauthorized('Refresh token has been revoked or expired. Please log in again.');
    }

    const [rows]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, institution_id, token_version, is_active
       FROM users WHERE id = ? LIMIT 1`,
      [decoded.id]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      throw ApiError.unauthorized('Account is inactive or no longer exists.');
    }

    const user = rows[0];
    if (
      decoded.tokenVersion !== undefined &&
      Number(decoded.tokenVersion) !== Number(user.token_version || 1)
    ) {
      throw ApiError.unauthorized('Session invalidated due to logout or password change.');
    }

    // Rotate refresh token: revoke the used jti and issue a fresh pair
    await pool.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE jti = ?', [decoded.jti]);

    const token = signAccessToken(user);
    const nextRefreshToken = await issueRefreshToken(user);

    return {
      token,
      refreshToken: nextRefreshToken,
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

  async logout(userId?: number, refreshToken?: string) {
    let resolvedUserId = userId;

    if (refreshToken) {
      try {
        const decoded: any = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, {
          ignoreExpiration: true,
        });
        if (decoded?.jti) {
          await pool.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE jti = ?', [decoded.jti]);
        }
        if (!resolvedUserId && decoded?.id) {
          resolvedUserId = Number(decoded.id);
        }
      } catch {
        // Ignore malformed token on logout
      }
    }

    if (resolvedUserId) {
      await pool.query(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
        [resolvedUserId]
      );
      await pool.query('UPDATE users SET token_version = token_version + 1 WHERE id = ?', [
        resolvedUserId,
      ]);
      invalidateTokenVersionCache(resolvedUserId);
    }

    return { loggedOut: true };
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const [rows]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, institution_id, token_version, password_hash
       FROM users WHERE id = ? LIMIT 1`,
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
    const nextVersion = Number(user.token_version || 1) + 1;

    await pool.query('UPDATE users SET password_hash = ?, token_version = ? WHERE id = ?', [
      newHash,
      nextVersion,
      userId,
    ]);
    await pool.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [userId]
    );
    invalidateTokenVersionCache(userId);

    const updatedUser = { ...user, token_version: nextVersion };
    const token = signAccessToken(updatedUser);
    const refreshToken = await issueRefreshToken(updatedUser);

    await auditService.record({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'UPDATE',
      resource: 'AUTH',
      details: 'Password changed securely by user (previous sessions revoked)',
      institutionId: Number(user.institution_id || 1),
    });

    return { updated: true, token, refreshToken };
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

  async forgotPassword(email: string, ipAddress = '127.0.0.1') {
    const cleanEmail = email.trim().toLowerCase();
    const [rows]: any = await pool.query(
      'SELECT id, name, email, role, institution_id, is_active FROM users WHERE email = ? LIMIT 1',
      [cleanEmail]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return {
        resetRequested: true,
        message: 'If that email is registered, a password reset token has been generated.',
      };
    }

    const user = rows[0];
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await pool.query(
      'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
      [user.id]
    );
    await pool.query(
      `INSERT INTO password_reset_tokens (token_hash, user_id, email, expires_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [tokenHash, user.id, user.email]
    );

    const mailResult = await mailService.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetToken: rawToken,
      expiresMinutes: 15,
    });

    await auditService.record({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'UPDATE',
      resource: 'AUTH_PASSWORD_RESET',
      details: `Requested password reset token from ${ipAddress} (delivery=${mailResult.provider})`,
      ipAddress,
      institutionId: Number(user.institution_id || 1),
    });

    return {
      resetRequested: true,
      emailSent: mailResult.delivered,
      ...(env.isProduction ? {} : { resetToken: rawToken }),
    };
  },

  async resetPassword(rawToken: string, newPassword: string, ipAddress = '127.0.0.1') {
    const cleanToken = rawToken.trim().toLowerCase();
    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');

    const [rows]: any = await pool.query(
      `SELECT token_hash, user_id, email, used_at, expires_at <= NOW() AS is_expired
       FROM password_reset_tokens
       WHERE token_hash = ? LIMIT 1`,
      [tokenHash]
    );

    if (
      rows.length === 0 ||
      rows[0].used_at !== null ||
      Number(rows[0].is_expired) !== 0
    ) {
      throw ApiError.badRequest('Invalid or expired password reset token.');
    }

    const prt = rows[0];
    const newHash = await bcrypt.hash(newPassword, 12);

    await pool.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = ?', [
      tokenHash,
    ]);
    await pool.query(
      'UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?',
      [newHash, prt.user_id]
    );
    await pool.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [prt.user_id]
    );
    invalidateTokenVersionCache(Number(prt.user_id));

    await auditService.record({
      userId: prt.user_id,
      userName: prt.email,
      userRole: 'student',
      action: 'UPDATE',
      resource: 'AUTH_PASSWORD_RESET',
      details: `Completed password reset via token from ${ipAddress}`,
      ipAddress,
    });

    return { passwordReset: true };
  },
};
