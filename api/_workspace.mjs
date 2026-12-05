import { createHash } from 'node:crypto';
import pg from 'pg';

let pool;
export const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const cookieName = '__Host-itjp_workspace';
export const reply = (body, status = 200, session = '') => Response.json(body, {
  status,
  headers: {
    'Cache-Control': 'no-store',
    ...(session ? { 'Set-Cookie': `${cookieName}=${session}; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict` } : {}),
  },
});

export function database() {
  if (!pool) {
    const url = new URL(process.env.DATABASE_URL);
    pool = new pg.Pool({
      host: url.hostname,
      port: Number(url.port || 5432),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.slice(1)),
      ssl: {
        rejectUnauthorized: true,
        ...(process.env.DATABASE_CA_CERT ? { ca: process.env.DATABASE_CA_CERT } : {}),
      },
      max: 2,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 5000,
      allowExitOnIdle: true,
      statement_timeout: 5000,
    });
    pool.on('error', () => {});
  }
  return pool;
}

export const readCookie = request => request.headers.get('cookie')?.split(';').map(value => value.trim())
  .find(value => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);

// Returns true when the workspace cookie belongs to a provisioned progress row.
export async function hasWorkspace(request) {
  const token = readCookie(request);
  if (!/^[0-9a-f]{64}$/.test(token ?? '') || !process.env.DATABASE_URL) return false;
  const key = createHash('sha256').update(token).digest('hex');
  const result = await database().query('SELECT 1 FROM itnihongo.progress WHERE key_hash = $1', [key]);
  return result.rows.length > 0;
}
