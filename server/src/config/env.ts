import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  const jwtSecret = process.env.JWT_SECRET || '';
  const refreshSecret = process.env.JWT_REFRESH_SECRET || '';
  if (
    jwtSecret.length < 16 ||
    jwtSecret.startsWith('change_me') ||
    jwtSecret.startsWith('replace_with')
  ) {
    throw new Error('[SECURITY FATAL] JWT_SECRET must be set to a strong random string (>=16 chars) in production.');
  }
  if (
    refreshSecret.length < 16 ||
    refreshSecret.startsWith('change_me') ||
    refreshSecret.startsWith('replace_with')
  ) {
    throw new Error('[SECURITY FATAL] JWT_REFRESH_SECRET must be set to a strong random string (>=16 chars) in production.');
  }
}

export const env = {
  PORT: parseInt(process.env.PORT || '5001', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: parseInt(process.env.DB_PORT || '3306', 10),
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'elingways',
  JWT_SECRET: process.env.JWT_SECRET || 'elingway_super_secure_jwt_secret_key_2026_@ush!',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'elingway_refresh_secret_key_2026_@ush!',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || process.env.JWT_EXPIRES_IN || '2h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '2h',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  ENFORCE_RBAC: process.env.ENFORCE_RBAC === 'true',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_SECURE: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'Elingway Support <no-reply@elingway.id>',
  APP_PUBLIC_URL: process.env.APP_PUBLIC_URL || 'http://localhost:5173',
  UPLOADS_DIR: process.env.UPLOADS_DIR || '',
  isProduction,
};
