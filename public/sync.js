const keyFormat = /^[0-9a-f]{64}$/;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const empty = value => value === undefined || value === '' || value === false || value === 0 ||
  (Array.isArray(value) && value.length === 0);

function merge(base, local, remote, firstLink = false, field = '') {
  if (equal(local, base)) return remote;
  if (equal(remote, base) || equal(local, remote)) return local;

  if (record(local) && record(remote)) {
    const keys = new Set([...Object.keys(remote), ...Object.keys(local)]);
    return Object.fromEntries([...keys].map(key => [key, merge(base?.[key], local[key], remote[key], firstLink, key)]));
  }
  if (field === 'checks' && Array.isArray(local) && Array.isArray(remote)) {
    return Array.from({ length: Math.max(local.length, remote.length) }, (_, i) =>
      merge(base?.[i], local[i], remote[i], firstLink));
  }
  return firstLink && !empty(remote) ? remote : local;
}

export function createProgressSync({ read, apply, validate, blank, update }) {
  const storageKey = 'itnihongo.sync.v1';
  let link;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (keyFormat.test(stored?.key ?? '')) {
      link = { key: stored.key, base: stored.base ? validate(stored.base) : null };
    }
  } catch {
    // Local lessons are still available with browser storage disabled.
  }

  let status = link ? 'Chờ đồng bộ' : 'Đang lưu trên trình duyệt';
  let busy = false;
  let queued = false;
  let timer;

  function change(message) {
    status = message;
    update();
  }

  async function request(method, payload) {
    const response = await fetch('/api/progress', {
      method,
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${link.key}`,
        ...(payload ? { 'Content-Type': 'application/json' } : {}),
      },
      body: payload ? JSON.stringify(payload) : undefined,
    });
    if (response.status === 409) return null;
    if (response.status === 404 && response.headers.get('content-type')?.includes('application/json')) {
      throw new Error('Mã đồng bộ chưa được cấp hoặc đã đổi.');
    }
    if (!response.ok) throw new Error('Máy chủ đồng bộ chưa truy cập được. Tiến độ vẫn được lưu trên thiết bị.');
    return response.json();
  }

  async function run(connecting = false) {
    if (!link) return;
    if (busy) {
      queued = true;
      return;
    }
    clearTimeout(timer);
    busy = true;
    change('Đang đồng bộ…');
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const { revision, snapshot } = await request('GET');
        const remote = validate(snapshot);
        const local = validate(read());
        const base = link.base ?? blank();
        const combined = validate(merge(base, local, remote, link.base === null));

        if (!equal(combined, remote)) {
          const saved = await request('PUT', { revision, snapshot: combined });
          if (!saved) continue;
        }

        link.base = combined;
        localStorage.setItem(storageKey, JSON.stringify(link));
        const latest = validate(read());
        const ownEdits = validate(merge(local, latest, combined));
        if (!equal(latest, ownEdits)) apply(ownEdits);
        change('Đã đồng bộ với Supabase');
        if (!equal(ownEdits, combined)) queued = true;
        return;
      }
      throw new Error('Tiến độ vừa thay đổi trên thiết bị khác. Bấm đồng bộ để thử lại.');
    } catch (error) {
      if (connecting) throw error;
      change(error.name === 'TimeoutError' || error instanceof TypeError
        ? 'Chưa kết nối được. Tiến độ vẫn được lưu trên thiết bị.'
        : error.message);
    } finally {
      busy = false;
      update();
      if (queued) {
        queued = false;
        schedule();
      }
    }
  }

  function schedule() {
    if (!link) return;
    clearTimeout(timer);
    if (busy) {
      queued = true;
    } else {
      timer = setTimeout(() => void run(), 300);
    }
  }

  async function connect(input) {
    if (busy || link) return;
    const key = input.trim().toLowerCase();
    if (!keyFormat.test(key)) throw new Error('Mã đồng bộ cần đủ 64 ký tự hex.');
    link = { key, base: null };
    try {
      await run(true);
    } catch (error) {
      link = undefined;
      change('Đang lưu trên trình duyệt');
      throw error;
    }
  }

  window.addEventListener('online', schedule);
  return {
    run,
    schedule,
    connect,
    get status() { return status; },
    get busy() { return busy; },
    get key() { return link?.key; },
  };
}
