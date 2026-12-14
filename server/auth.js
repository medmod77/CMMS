// Password hashing and session tokens, using only Node built-ins so the
// server has no native build step and installs anywhere on the plant network.
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { readJSON, writeJSON } from './store.js';

const USERS_FILE = 'users.json';
const SESSIONS_FILE = 'sessions.json';

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_SECRET = loadOrCreateSecret();

function loadOrCreateSecret() {
  const state = readJSON('server-secret.json', null);
  if (state && typeof state.secret === 'string') return state.secret;
  const secret = randomBytes(48).toString('hex');
  writeJSON('server-secret.json', { secret, createdAt: new Date().toISOString() });
  return secret;
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [scheme, salt, expected] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expected, 'hex');
  if (actual.length !== expectedBuf.length) return false;
  return timingSafeEqual(actual, expectedBuf);
}

export function getUsers() {
  return readJSON(USERS_FILE, []);
}

export function saveUsers(users) {
  writeJSON(USERS_FILE, users);
}

export function findUser(username) {
  const key = String(username || '').trim().toLowerCase();
  return getUsers().find((u) => u.username.toLowerCase() === key) || null;
}

export function createUser({ username, password, displayName, role }) {
  const users = getUsers();
  const key = String(username).trim().toLowerCase();
  if (users.some((u) => u.username.toLowerCase() === key)) {
    throw Object.assign(new Error('این نام کاربری قبلاً ثبت شده است.'), { status: 409 });
  }
  const user = {
    id: `u-${randomBytes(8).toString('hex')}`,
    username: String(username).trim(),
    displayName: displayName?.trim() || String(username).trim(),
    role: role === 'technician' ? 'technician' : 'manager',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    disabled: false,
  };
  users.push(user);
  saveUsers(users);
  return user;
}

// ---------------------------------------------------------------- sessions

function getSessions() {
  return readJSON(SESSIONS_FILE, {});
}

function saveSessions(sessions) {
  writeJSON(SESSIONS_FILE, sessions);
}

export function issueToken(user) {
  const token = randomBytes(32).toString('hex');
  const sessions = getSessions();
  sessions[token] = {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    createdAt: Date.now(),
  };
  saveSessions(pruneExpired(sessions));
  return token;
}

function pruneExpired(sessions) {
  const now = Date.now();
  for (const [token, session] of Object.entries(sessions)) {
    if (!session || now - session.createdAt > SESSION_TTL_MS) delete sessions[token];
  }
  return sessions;
}

export function revokeToken(token) {
  const sessions = getSessions();
  delete sessions[token];
  saveSessions(sessions);
}

export function sessionFromToken(token) {
  if (!token) return null;
  const sessions = pruneExpired(getSessions());
  saveSessions(sessions);
  const session = sessions[token];
  if (!session) return null;

  // A user disabled or deleted after the token was issued must lose access.
  const user = getUsers().find((u) => u.id === session.userId);
  if (!user || user.disabled) return null;

  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  };
}

export function sign(payload) {
  return createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
}

export function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    disabled: !!user.disabled,
    createdAt: user.createdAt,
  };
}

export function ensureDefaultAdmin() {
  const users = getUsers();
  if (users.length > 0) return null;
  const admin = createUser({
    username: 'admin',
    password: 'admin123',
    displayName: 'مدیر سیستم',
    role: 'manager',
  });
  console.log('='.repeat(60));
  console.log('  حساب مدیر پیش‌فرض ساخته شد — حتماً پسورد را تغییر دهید:');
  console.log(`    نام کاربری: admin     پسورد: admin123`);
  console.log('='.repeat(60));
  return admin;
}
