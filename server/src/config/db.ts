import mysql from 'mysql2/promise';
import { env } from './env.ts';

export const dbConfig = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_POOL_LIMIT || '50', 10),
  queueLimit: 200,
  timezone: '+07:00',
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
};

// Root connection (used during boot to check or create target database)
export async function getRootConnection() {
  return await mysql.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
  });
}

// Connection pool for normal operations
export const pool = mysql.createPool(dbConfig);

// Helper for database transactions
export async function withTransaction<T>(callback: (conn: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export default pool;
