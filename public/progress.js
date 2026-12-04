const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function merge(base, local, server, field = '') {
  if (equal(local, base)) return server;
  if (equal(server, base) || equal(local, server)) return local;

  if (record(local) && record(server)) {
    const keys = new Set([...Object.keys(server), ...Object.keys(local)]);
    return Object.fromEntries([...keys].map(key => [key, merge(base?.[key], local[key], server[key], key)]));
  }
  if (field === 'checks' && Array.isArray(local) && Array.isArray(server)) {
    return Array.from({ length: Math.max(local.length, server.length) }, (_, i) =>
      merge(base?.[i], local[i], server[i]));
  }
  return local;
}

export function createProgressStore({ read, apply, validate, update, notify }) {
  let revision = null;
  let confirmed;
  let writing = false;
  let loading = false;
  let pending = false;
  let message;

  async function request(method, { key, snapshot } = {}) {
    const response = await fetch('/api/progress', {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
      headers: {
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
        ...(snapshot ? { 'Content-Type': 'application/json' } : {}),
      },
      body: snapshot ? JSON.stringify({ revision, snapshot }) : undefined,
    });
    if (response.status === 409) return null;
    if (response.status === 401 || response.status === 404 && key) {
      throw new Error('Mở app bằng liên kết riêng để lưu tiến độ.');
    }
    if (!response.ok) throw new Error('Không kết nối được kho tiến độ.');
    return response.json();
  }

  async function load(key) {
    if (loading) return;
    loading = true;
    update('Đang tải tiến độ…');
    try {
      const remote = await request('GET', { key });
      confirmed = validate(remote.snapshot);
      revision = remote.revision;
      apply(confirmed);
      update('');
    } catch (error) {
      update(error.message, Boolean(key) || !error.message.includes('liên kết riêng'));
    } finally {
      loading = false;
    }
  }

  async function flush() {
    if (writing || !pending || revision === null) return;
    writing = true;
    try {
      let conflicts = 0;
      while (pending) {
        pending = false;
        const snapshot = validate(read());
        if (equal(snapshot, confirmed)) continue;
        const result = await request('PUT', { snapshot });
        if (!result) {
          if (++conflicts > 3) throw new Error('Tiến độ đang được cập nhật.');
          const remote = await request('GET');
          const server = validate(remote.snapshot);
          const local = validate(read());
          const combined = validate(merge(confirmed, local, server));
          revision = remote.revision;
          confirmed = server;
          if (!equal(local, combined)) apply(combined);
          pending = true;
        } else {
          revision = result.revision;
          confirmed = snapshot;
          conflicts = 0;
        }
      }
      update('');
      if (message) notify(message);
      message = undefined;
    } catch {
      pending = true;
      update('Chưa lưu được vào Supabase. Giữ trang mở và thử lại.', true);
    } finally {
      writing = false;
    }
  }

  function save(savedMessage) {
    if (revision === null) return;
    pending = true;
    if (savedMessage) message = savedMessage;
    void flush();
  }

  window.addEventListener('online', () => {
    if (revision === null) void load();
    else void flush();
  });
  window.addEventListener('beforeunload', event => {
    if (pending || writing) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  return { load, flush, save, get ready() { return revision !== null; } };
}
