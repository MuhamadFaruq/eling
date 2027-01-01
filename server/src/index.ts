import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.ts';
import { logger } from './utils/logger.ts';
import apiRouter from './routes/index.ts';
import { apiLimiter } from './middlewares/rateLimiter.ts';
import { errorHandler } from './middlewares/errorHandler.ts';
import { initializeDatabase } from './db/initDb.ts';
import { pool } from './config/db.ts';

const app = express();
const PORT = env.PORT;

app.set('trust proxy', 1);
app.disable('x-powered-by');

// 0. Request ID Correlation Header
app.use((req, res, next) => {
  const reqId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
  res.setHeader('X-Request-Id', reqId);
  next();
});

// 1. Security Headers via Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// 2. CORS Configuration
const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: !env.isProduction && env.CORS_ORIGIN === '*' ? true : allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-Enforce-RBAC',
    'X-File-Name',
    'X-File-Category',
  ],
  exposedHeaders: ['Content-Disposition', 'Content-Range', 'Accept-Ranges', 'Content-Length'],
}));

// 3. HTTP Request Logging (Structured JSON in production, concise dev line locally)
if (env.isProduction) {
  app.use(
    morgan((tokens, req, res) =>
      JSON.stringify({
        ts: tokens.date(req, res, 'iso'),
        reqId: res.getHeader('X-Request-Id'),
        method: tokens.method(req, res),
        url: tokens.url(req, res)?.replace(/([?&]token=)[^&]+/, '$1***'),
        status: Number(tokens.status(req, res) || 0),
        ms: Number(tokens['response-time'](req, res) || 0),
      })
    )
  );
} else {
  app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));
}

// 4. Body Parsers with payload limits
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// 5. Rate Limiter for general API traffic
app.use('/api', apiLimiter);

// 6. Health Check Endpoint (Returns 503 if MySQL is disconnected)
app.get('/api/health', async (req, res) => {
  let dbStatus = 'connected';
  try {
    await pool.query('SELECT 1');
  } catch {
    dbStatus = 'disconnected';
  }

  const isHealthy = dbStatus === 'connected';
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    version: '2.0.0-enterprise',
    service: 'Elingways Core API',
    database: env.isProduction
      ? { status: dbStatus }
      : { name: env.DB_NAME, host: env.DB_HOST, status: dbStatus },
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// 7. Mount Core API Routes
app.use('/api', apiRouter);

// Structured 404 for unmatched /api routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
    timestamp: new Date().toISOString(),
  });
});

// 8. Centralized Error Handling Middleware
app.use(errorHandler);

// 9. Server Bootstrap with Graceful Shutdown
let server: any;

async function bootstrap() {
  try {
    await initializeDatabase();

    server = app.listen(PORT, () => {
      logger.info('====================================================');
      logger.success(`🚀 ELINGWAY Enterprise Server running on port ${PORT}`);
      logger.info(`📡 Health Check:  http://localhost:${PORT}/api/health`);
      logger.info(`📚 API Spec/Docs: http://localhost:${PORT}/api/docs`);
      logger.info(`🔐 Auth Endpoint: http://localhost:${PORT}/api/auth/login`);
      logger.info(`📊 Admin API:     http://localhost:${PORT}/api/admin/overview`);
      logger.info('====================================================');
    });
  } catch (error: any) {
    logger.error('Fatal initialization error:', error.message);
    process.exit(1);
  }
}

function gracefulShutdown(signal: string) {
  logger.warn(`Received ${signal}. Gracefully closing server...`);
  const forceExitTimer = setTimeout(() => {
    logger.error('Force exiting after graceful shutdown timeout.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed.');
      try {
        await pool.end();
        logger.info('MySQL connection pool drained.');
      } catch (err: any) {
        logger.error('Error closing pool:', err.message);
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

bootstrap();

export default app;
