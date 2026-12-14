// Shared-data client: talks to the plant server, and keeps working when the
// network drops. Every collection is mirrored to localStorage so the app is
// fully usable on the shop floor with no connection at all.

const TOKEN_KEY = 'cmms_internal_token';
const LAST_SYNC_KEY = 'cmms_internal_last_sync';

// Queued edits are stored per-collection so a crash cannot lose a whole batch.
const QUEUE_PREFIX = 'cmms_internal_queue_';

export type CollectionName =
  | 'machines'
  | 'workOrders'
  | 'spareParts'
  | 'stockTransactions'
  | 'operatingHours'
  | 'rcaRecords'
  | 'knowledgeArticles'
  | 'dailyChecklists';

export interface SyncUser {
  id: string;
  username: string;
  displayName: string;
  role: 'manager' | 'technician';
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exhausted: the caller keeps working from memory rather than crashing.
  }
}

// ----------------------------------------------------------------- session

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    // Distinguish "server unreachable" from "server said no".
    throw new ApiError('ارتباط با سرور کارخانه برقرار نشد.', 0);
  }

  const text = await response.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }

  if (!response.ok) {
    throw new ApiError(data?.error || `خطای سرور (${response.status})`, response.status);
  }
  return data as T;
}

// ------------------------------------------------------------------- queue

function queueKey(collection: CollectionName) {
  return `${QUEUE_PREFIX}${collection}`;
}

export function getQueuedIds(collection: CollectionName): Set<string> {
  return new Set(readJSON<{ ids: string[] }>(queueKey(collection), { ids: [] }).ids || []);
}

function setQueuedIds(collection: CollectionName, ids: Set<string>) {
  writeJSON(queueKey(collection), { ids: [...ids] });
}

export function markDirty(collection: CollectionName, id: string) {
  const ids = getQueuedIds(collection);
  ids.add(id);
  setQueuedIds(collection, ids);
}

export function pendingCount(): number {
  const total: CollectionName[] = [
    'machines', 'workOrders', 'spareParts', 'stockTransactions',
    'operatingHours', 'rcaRecords', 'knowledgeArticles', 'dailyChecklists',
  ];
  return total.reduce((sum, c) => sum + getQueuedIds(c).size, 0);
}

export function clearQueue() {
  ([
    'machines', 'workOrders', 'spareParts', 'stockTransactions',
    'operatingHours', 'rcaRecords', 'knowledgeArticles', 'dailyChecklists',
  ] as CollectionName[]).forEach((c) => setQueuedIds(c, new Set()));
}

// -------------------------------------------------------------------- sync

const lastSync = () => Number(localStorage.getItem(LAST_SYNC_KEY) || 0);
const setLastSync = (ms: number) => {
  try { localStorage.setItem(LAST_SYNC_KEY, String(ms)); } catch {}
};

export interface PushResult {
  pushed: number;
  pulled: Record<CollectionName, any[]>;
}

/**
 * Send local edits to the server, then merge in whatever the server has that
 * this device has not seen. Called on login, on reconnect, and on demand.
 */
export async function syncCollection(
  collection: CollectionName,
  localRecords: any[],
  opts: { replace?: boolean; user?: SyncUser | null } = {},
): Promise<{ records: any[]; serverTime: number }> {
  const dirty = getQueuedIds(collection);
  const since = lastSync();

  // Only send records this device actually changed, unless a manager is
  // deliberately overwriting the server copy wholesale.
  const toPush = opts.replace
    ? localRecords
    : localRecords.filter((r) => r && dirty.has(r.id));

  const method = opts.replace ? 'PUT' : 'POST';
  const body = JSON.stringify({
    records: opts.replace
      ? localRecords
      : toPush.map((r) => ({
          ...r,
          updatedAt: r.updatedAt || new Date().toISOString(),
          updatedBy: opts.user?.displayName || r.updatedBy,
        })),
  });

  const result = await apiFetch<{ ok: boolean; updatedAt: string; serverTime?: number }>(
    `/sync/${collection}?since=${since}`,
    { method, body },
  );

  if (!opts.replace) {
    dirty.clear();
    toPush.forEach((r) => dirty.delete(r.id));
    setQueuedIds(collection, dirty);
  }

  // Pull back the authoritative set. `since` is read once per sync run by the
  // caller, so every collection in that run is filtered against the same
  // watermark — advancing it per collection would starve the ones after it.
  const pull = await apiFetch<{ records: any[]; updatedAt: string; serverTime: number }>(
    `/sync/${collection}?since=${since}`,
  );

  return { records: pull.records, serverTime: pull.serverTime };
}

/**
 * Record the server watermark once a full multi-collection sync has finished.
 * It must come from the server, not the local clock: the two can differ, and a
 * local timestamp would filter out records written just after this sync.
 */
export function commitSyncWatermark(serverTime: number) {
  setLastSync(serverTime);
}

export async function fullReplace(
  collection: CollectionName,
  records: any[],
  user?: SyncUser | null,
) {
  return apiFetch(`/sync/${collection}`, { method: 'PUT', body: JSON.stringify({ records }) });
}

export function resetLastSync() {
  setLastSync(0);
}

export function isOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}
