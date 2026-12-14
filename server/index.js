// CMMS internal plant server.
// Serves the built web app, authenticates users, and stores shared factory data.
import express from 'express';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { readJSON, writeJSON, DATA_DIR } from './store.js';
import {
  ensureDefaultAdmin, findUser, verifyPassword, issueToken, revokeToken,
  sessionFromToken, getUsers, saveUsers, createUser, publicUser, hashPassword,
} from './auth.js';

const HERE = (() => {
  try {
    return dirname(fileURLToPath(import.meta.url));
  } catch {
    // Bundled single-executable build: import.meta.url is unavailable.
    return dirname(process.argv[1] || process.execPath);
  }
})();
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';

// Served web folder. In the packaged layout web/dist sits next to the exe;
// in development it is ../web/dist relative to server/.
const WEB_CANDIDATES = [
  join(dirname(process.execPath), 'web', 'dist'),
  join(dirname(process.execPath), '..', 'web', 'dist'),
  join(HERE, '..', 'web', 'dist'),
];
const WEB_DIR = WEB_CANDIDATES.find((p) => existsSync(p)) || WEB_CANDIDATES[2];

// Collections the client may sync. Technicians can write these; anything that
// reconfigures the plant (users) stays manager-only.
const SYNC_COLLECTIONS = [
  'machines', 'workOrders', 'spareParts', 'stockTransactions',
  'operatingHours', 'rcaRecords', 'knowledgeArticles', 'dailyChecklists',
];

const app = express();
app.use(express.json({ limit: '25mb' }));

ensureDefaultAdmin();

// ------------------------------------------------------------------ helpers

function tokenFrom(req) {
  const header = req.get('authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

function requireAuth(req, res, next) {
  const session = sessionFromToken(tokenFrom(req));
  if (!session) return res.status(401).json({ error: 'نشست معتبر نیست. دوباره وارد شوید.' });
  req.session = session;
  next();
}

function requireManager(req, res, next) {
  if (req.session?.role !== 'manager') {
    return res.status(403).json({ error: 'این عملیات تنها برای مدیر سامانه مجاز است.' });
  }
  next();
}

const collectionFile = (name) => `${name}.json`;

function readCollection(name) {
  return readJSON(collectionFile(name), { records: [], updatedAt: null });
}

function writeCollection(name, records) {
  writeJSON(collectionFile(name), { records, updatedAt: new Date().toISOString() });
}

// --------------------------------------------------------------------- auth

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'نام کاربری و پسورد الزامی است.' });
  }
  const user = findUser(username);
  // Same message for unknown user and wrong password so the form cannot be
  // used to discover which accounts exist.
  if (!user || user.disabled || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'نام کاربری یا پسورد نادرست است.' });
  }
  res.json({ token: issueToken(user), user: publicUser(user) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  revokeToken(tokenFrom(req));
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.session });
});

// -------------------------------------------------------------------- users

app.get('/api/users', requireAuth, requireManager, (_req, res) => {
  res.json({ users: getUsers().map(publicUser) });
});

app.post('/api/users', requireAuth, requireManager, (req, res) => {
  const { username, password, displayName, role } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'نام کاربری و پسورد الزامی است.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'پسورد باید حداقل ۶ کاراکتر باشد.' });
  }
  try {
    const user = createUser({ username, password, displayName, role });
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.patch('/api/users/:id', requireAuth, requireManager, (req, res) => {
  const users = getUsers();
  const index = users.findIndex((u) => u.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'کاربر یافت نشد.' });

  const { displayName, role, password, disabled } = req.body || {};
  const user = users[index];

  if (displayName !== undefined) user.displayName = String(displayName).trim() || user.username;
  if (role !== undefined) user.role = role === 'technician' ? 'technician' : 'manager';
  if (password) {
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'پسورد باید حداقل ۶ کاراکتر باشد.' });
    }
    user.passwordHash = hashPassword(password);
  }
  if (disabled !== undefined) user.disabled = !!disabled;

  // The last enabled manager must keep their access, or nobody could log in.
  const enabledManagers = users.filter((u) => u.role === 'manager' && !u.disabled);
  if (enabledManagers.length === 0) {
    return res.status(400).json({ error: 'حداقل یک مدیر فعال باید در سیستم باقی بماند.' });
  }

  saveUsers(users);
  res.json({ user: publicUser(user) });
});

app.delete('/api/users/:id', requireAuth, requireManager, (req, res) => {
  const users = getUsers();
  const target = users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'کاربر یافت نشد.' });

  const remaining = users.filter((u) => u.id !== req.params.id);
  if (remaining.filter((u) => u.role === 'manager' && !u.disabled).length === 0) {
    return res.status(400).json({ error: 'آخرین مدیر فعال را نمی‌توان حذف کرد.' });
  }
  saveUsers(remaining);
  res.json({ ok: true });
});

// --------------------------------------------------------------------- sync

// Pull: the client sends the timestamp of its last successful pull so it only
// receives what changed since then.
app.get('/api/sync/:collection', requireAuth, (req, res) => {
  const name = req.params.collection;
  if (!SYNC_COLLECTIONS.includes(name)) {
    return res.status(400).json({ error: 'مجموعه داده نامعتبر است.' });
  }
  const data = readCollection(name);
  const since = Number(req.query.since) || 0;

  const records = since
    ? data.records.filter((r) => (Date.parse(r.updatedAt) || 0) > since)
    : data.records;

  res.json({
    records,
    updatedAt: data.updatedAt,
    serverTime: Date.now(),
  });
});

// Push: upsert a batch of records the client changed while offline.
app.post('/api/sync/:collection', requireAuth, (req, res) => {
  const name = req.params.collection;
  if (!SYNC_COLLECTIONS.includes(name)) {
    return res.status(400).json({ error: 'مجموعه داده نامعتبر است.' });
  }
  const incoming = Array.isArray(req.body?.records) ? req.body.records : [];
  if (incoming.length > 5000) {
    return res.status(413).json({ error: 'حجم ارسال بیش از حد مجاز است.' });
  }

  const data = readCollection(name);
  const byId = new Map(data.records.map((r) => [r.id, r]));
  const stamp = new Date().toISOString();

  for (const record of incoming) {
    if (!record || typeof record.id !== 'string' || !record.id) continue;
    const existing = byId.get(record.id);

    // Last-write-wins, but only when the client edit is genuinely newer.
    // Otherwise a device with a slow clock could silently erase a co-worker's work.
    const incomingAt = Date.parse(record.updatedAt) || 0;
    const existingAt = existing ? Date.parse(existing.updatedAt) || 0 : 0;
    if (existing && incomingAt < existingAt) continue;

    const next = {
      ...record,
      updatedAt: stamp,
      updatedBy: req.session.displayName || req.session.username,
    };
    byId.set(record.id, next);
  }

  const records = [...byId.values()];
  writeCollection(name, records);
  res.json({ ok: true, count: records.length, updatedAt: new Date().toISOString() });
});

// Whole-plant reset (manager only) — the client sends the current records to
// replace the server copy, used by "restore backup" and "reset to defaults".
app.put('/api/sync/:collection', requireAuth, requireManager, (req, res) => {
  const name = req.params.collection;
  if (!SYNC_COLLECTIONS.includes(name)) {
    return res.status(400).json({ error: 'مجموعه داده نامعتبر است.' });
  }
  const records = Array.isArray(req.body?.records) ? req.body.records : [];
  const stamp = new Date().toISOString();
  const stamped = records.map((r) => ({
    ...r,
    updatedAt: stamp,
    updatedBy: req.session.displayName || req.session.username,
  }));
  writeCollection(name, stamped);
  res.json({ ok: true, count: stamped.length, updatedAt: stamp });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: Date.now(), collections: SYNC_COLLECTIONS });
});

// ------------------------------------------------------------------ frontend

if (existsSync(WEB_DIR)) {
  app.use(express.static(WEB_DIR));
  // Client-side routing: any unknown path falls back to the SPA shell.
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(join(WEB_DIR, 'index.html')));
} else {
  app.get('/', (_req, res) => {
    res.status(200).send('CMMS internal server is running. Build the web app into ../web/dist to serve the UI.');
  });
}

app.listen(PORT, HOST, () => {
  console.log('  +==============================================================+');
  console.log('  |   CMMS - Maintenance Management System               |');
  console.log('  |   Tose Peyvand Industrial Co.                       |');
  console.log('  +==============================================================+');
  console.log(`   On this computer:  http://localhost:${PORT}`);
  console.log(`   Network address for other plant computers:`);
  console.log(`     http://<LAN-IP>:${PORT}`);
  console.log(`   First login   username: admin    password: admin123`);
  console.log(`   Change this password right after signing in.`);
  console.log(`   Data folder: ${DATA_DIR}`);
  console.log(`   To stop the server press Ctrl+C.`);
});
