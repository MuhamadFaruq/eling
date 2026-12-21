import crypto from 'crypto';
import rateLimit, { ipKeyGenerator, MemoryStore } from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.ts';

// Campus-safe API Rate Limiter: keyed by hashed Bearer token for authenticated users
// (prevents shared campus Wi-Fi NAT IPs from throttling hundreds of concurrent learners)
const apiStore = new MemoryStore();
const authStore = new MemoryStore();
const authIpStore = new MemoryStore();

export async function clearRequestCounters() {
  await apiStore.resetAll();
  await authStore.resetAll();
  await authIpStore.resetAll();
}

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  store: apiStore,
  keyGenerator: (req) => {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const tokenHash = crypto.createHash('sha256').update(auth.slice(7)).digest('hex').slice(0, 16);
      return `user:${tokenHash}`;
    }
    return ipKeyGenerator(req.ip || '127.0.0.1');
  },
  handler: (req, res, next) => {
    next(new ApiError(429, 'Too many requests, please try again in a minute.'));
  },
});

// Auth IP Limiter: prevents password spraying across many different emails from a single IP.
// Uses skipSuccessfulRequests so hundreds of legitimate logins behind a shared campus Wi-Fi NAT
// never lock out the campus, while failed password-spraying attempts are still strictly blocked.
const AUTH_IP_MAX = Math.max(20, Number(process.env.AUTH_IP_RATE_LIMIT_MAX || 120) || 120);

export const authIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: AUTH_IP_MAX,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  store: authIpStore,
  keyGenerator: (req) => ipKeyGenerator(req.ip || '127.0.0.1'),
  handler: (req, res, next) => {
    next(new ApiError(429, 'Too many failed authentication attempts from this network. Please wait 15 minutes before trying again.'));
  },
});

// Auth Limiter: keyed by normalized IP + target email so one failed login doesn't lock out a whole campus NAT
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  store: authStore,
  keyGenerator: (req) => {
    const ip = ipKeyGenerator(req.ip || '127.0.0.1');
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : 'anon';
    return `${ip}:${email}`;
  },
  handler: (req, res, next) => {
    next(new ApiError(429, 'Too many login attempts for this account. Please wait 15 minutes before trying again.'));
  },
});
