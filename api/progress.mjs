import { createHash } from 'node:crypto';
import pg from 'pg';

let pool;
const maxBytes = 160_000;
const sections = ['days', 'words', 'reviews', 'interviews'];
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const cookieName = '__Host-itjp_workspace';
const reply = (body, status = 200, session = '') => Response.json(body, {
  status,
  headers: {
    'Cache-Control': 'no-store',
    ...(session ? { 'Set-Cookie': `${cookieName}=${session}; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict` } : {}),
  },
});

function database() {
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

async function readJson(request) {
  if (!request.body || !request.headers.get('content-type')?.startsWith('application/json')) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

export default {
  async fetch(request) {
    if (!['GET', 'PUT'].includes(request.method)) return reply({ error: 'method_not_allowed' }, 405);
    const openingKey = request.method === 'GET'
      ? request.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
      : undefined;
    const cookie = request.headers.get('cookie')?.split(';').map(value => value.trim())
      .find(value => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    const token = openingKey ?? cookie;
    if (!/^[0-9a-f]{64}$/.test(token ?? '')) return reply({ error: 'missing_access' }, 401);
    if (!process.env.DATABASE_URL) return reply({ error: 'not_configured' }, 503);

    const key = createHash('sha256').update(token).digest('hex');
    try {
      if (request.method === 'GET') {
        const result = await database().query(
          'SELECT revision, snapshot FROM itnihongo.progress WHERE key_hash = $1', [key],
        );
        return result.rows.length ? reply(result.rows[0], 200, openingKey) : reply({ error: 'unknown_key' }, 401);
      }
      const body = await readJson(request);
      if (!record(body) || !Number.isInteger(body.revision) || body.revision < 1 || body.revision >= 2147483647 ||
          !record(body.snapshot) || body.snapshot.version !== 1 ||
          !sections.every(name => record(body.snapshot[name]))) {
        return reply({ error: 'invalid_snapshot' }, 400);
      }
      const result = await database().query(
        `UPDATE itnihongo.progress SET snapshot = $2, revision = revision + 1, updated_at = now()
         WHERE key_hash = $1 AND revision = $3 RETURNING revision`,
        [key, JSON.stringify(body.snapshot), body.revision],
      );
      return result.rows.length ? reply(result.rows[0]) : reply({ error: 'revision_conflict' }, 409);
    } catch (error) {
      console.error('Progress store unavailable', error?.code ?? error?.name);
      return reply({ error: 'unavailable' }, 503);
    }
  },
};
