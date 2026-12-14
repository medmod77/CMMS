// Atomic JSON file store. Writes go to a temp file first so a power cut
// mid-write cannot leave a truncated database behind.
//
// Data directory resolution (matches the shipped server binary):
//   1. CMMS_DATA_DIR env var, when set
//   2. %ProgramData%\CMMS Plant Server\data when installed under Program Files
//   3. <app dir>/data   (portable / development)
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

function appDir() {
  try {
    return dirname(fileURLToPath(import.meta.url));
  } catch {
    return dirname(process.argv[1] || process.execPath);
  }
}

function resolveDataDir() {
  if (process.env.CMMS_DATA_DIR) return process.env.CMMS_DATA_DIR;
  const here = appDir();
  const lower = here.toLowerCase();
  if (lower.includes('\\program files\\') || lower.includes('\\program files (x86)\\')) {
    const programData = process.env.ProgramData || 'C:\\ProgramData';
    return join(programData, 'CMMS Plant Server', 'data');
  }
  const candidates = [
    join(here, 'data'),
    join(here, '..', 'data'),
  ];
  if (process.argv[1] && /\.exe$/i.test(process.argv[1])) {
    candidates.unshift(join(dirname(process.execPath), 'data'));
  }
  return candidates.find((p) => existsSync(p)) || candidates[0];
}

const DATA_DIR = resolveDataDir();

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

export function readJSON(name, fallback) {
  ensureDir();
  const path = join(DATA_DIR, name);
  if (!existsSync(path)) return fallback;
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'));
    return parsed ?? fallback;
  } catch (err) {
    // A corrupt file must not take the server down; keep a copy for recovery.
    try { renameSync(path, `${path}.corrupt-${Date.now()}`); } catch {}
    console.error(`[store] ${name} was unreadable and has been quarantined:`, err.message);
    return fallback;
  }
}

export function writeJSON(name, value) {
  ensureDir();
  const path = join(DATA_DIR, name);
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  renameSync(tmp, path);
}

export { DATA_DIR };