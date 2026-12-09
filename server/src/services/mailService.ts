import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env.ts';
import { logger } from '../utils/logger.ts';

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      ...(env.SMTP_USER
        ? {
            auth: {
              user: env.SMTP_USER,
              pass: env.SMTP_PASS,
            },
          }
        : {}),
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return cachedTransporter;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface SendPasswordResetInput {
  to: string;
  name: string;
  resetToken: string;
  expiresMinutes?: number;
}

export interface SendMailResult {
  delivered: boolean;
  provider: 'smtp' | 'dev-log' | 'none' | 'smtp-error';
  messageId?: string;
}

/**
 * Sends transactional password reset emails via Nodemailer SMTP when configured.
 */
export const mailService = {
  isConfigured(): boolean {
    return Boolean(env.SMTP_HOST);
  },

  async sendPasswordResetEmail({
    to,
    name,
    resetToken,
    expiresMinutes = 15,
  }: SendPasswordResetInput): Promise<SendMailResult> {
    const transporter = getTransporter();
    if (!transporter) {
      if (env.isProduction) {
        logger.warn(
          `[MAIL] SMTP_HOST is not configured in production; password reset email for ${to} was not sent.`,
        );
        return { delivered: false, provider: 'none' };
      }
      logger.info(`[MAIL DEV PREVIEW] Password reset requested for ${to} (valid ${expiresMinutes}m).`);
      return { delivered: false, provider: 'dev-log' };
    }

    const safeName = escapeHtml(name || 'Learner');
    const safeToken = escapeHtml(resetToken);
    const safeUrl = escapeHtml(env.APP_PUBLIC_URL);
    const subject = 'Reset Password — Elingway Learning Platform';

    const text = [
      `Halo ${name || 'Learner'},`,
      '',
      `Kami menerima permintaan untuk mereset password akun Elingway Anda (${to}).`,
      `Gunakan token reset berikut dalam ${expiresMinutes} menit:`,
      '',
      resetToken,
      '',
      `Masukkan token ini pada halaman Login -> Forgot Password di ${env.APP_PUBLIC_URL}.`,
      'Jika Anda tidak meminta reset password, abaikan email ini.',
    ].join('\n');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b; line-height: 1.55;">
        <h2 style="color: #0f172a; margin-bottom: 12px;">Reset Password Elingway</h2>
        <p>Halo <strong>${safeName}</strong>,</p>
        <p>Kami menerima permintaan untuk mereset password akun Elingway Anda. Salin token di bawah ini dan masukkan pada form <em>Forgot Password</em> (berlaku <strong>${expiresMinutes} menit</strong>):</p>
        <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; font-family: monospace; font-size: 13px; word-break: break-all; margin: 16px 0; color: #0f172a;">
          ${safeToken}
        </div>
        <p style="font-size: 13px; color: #475569;">Buka portal: <a href="${safeUrl}" style="color: #2563eb;">${safeUrl}</a></p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b;">Jika Anda tidak meminta reset password, Anda dapat mengabaikan email ini. Token tidak akan berlaku setelah ${expiresMinutes} menit atau setelah dipakai satu kali.</p>
      </div>
    `;

    try {
      const info = await transporter.sendMail({
        from: env.SMTP_FROM,
        to,
        subject,
        text,
        html,
      });
      logger.info(`[MAIL] Password reset email sent to ${to} (messageId=${info.messageId})`);
      return { delivered: true, provider: 'smtp', messageId: info.messageId };
    } catch (err: any) {
      logger.error(`[MAIL ERROR] Failed to send password reset email to ${to}:`, err?.message || err);
      return { delivered: false, provider: 'smtp-error' };
    }
  },
};
