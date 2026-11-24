import { pool } from '../config/db.ts';
import { logger } from '../utils/logger.ts';

export interface AuditLogInput {
  userId?: number;
  userName?: string;
  userRole?: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'EXPORT';
  resource: string;
  details?: string;
  ipAddress?: string;
}

export const auditService = {
  async record(log: AuditLogInput) {
    try {
      await pool.query(
        `INSERT INTO audit_logs (user_id, user_name, user_role, action, resource, details, ip_address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          log.userId || null,
          log.userName || 'System/Admin',
          log.userRole || 'admin',
          log.action,
          log.resource,
          log.details || null,
          log.ipAddress || '127.0.0.1',
        ]
      );
    } catch (err: any) {
      logger.warn('[AuditService] Failed to record audit log:', err.message);
    }
  },

  async getRecentLogs(limit = 20) {
    const [rows]: any = await pool.query(
      `SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?`,
      [limit]
    );
    return rows;
  },
};
