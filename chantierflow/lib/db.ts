import type { SQLiteDatabase } from 'expo-sqlite';

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS clients(id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, email TEXT, address TEXT, notes TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, client_id TEXT REFERENCES clients(id), title TEXT NOT NULL, address TEXT, status TEXT NOT NULL DEFAULT 'À planifier', scheduled_at TEXT, notes TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS interventions(id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id), title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'À faire', date TEXT, notes TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id), intervention_id TEXT REFERENCES interventions(id), uri TEXT NOT NULL, caption TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id), kind TEXT NOT NULL, title TEXT NOT NULL, amount REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'Brouillon', local_uri TEXT, created_at TEXT NOT NULL, line_items TEXT NOT NULL DEFAULT '[]');
    CREATE TABLE IF NOT EXISTS grants(id TEXT PRIMARY KEY, job_id TEXT REFERENCES jobs(id), region TEXT NOT NULL, work_type TEXT, status TEXT NOT NULL DEFAULT 'À préparer', checklist TEXT NOT NULL DEFAULT '[]', notes TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS recordings(id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id), title TEXT NOT NULL, participant TEXT, audio_uri TEXT NOT NULL, duration_ms INTEGER NOT NULL DEFAULT 0, consent_confirmed INTEGER NOT NULL DEFAULT 0, transcript TEXT, summary TEXT, actions TEXT NOT NULL DEFAULT '[]', ai_status TEXT NOT NULL DEFAULT 'À analyser', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS voice_notes(id TEXT PRIMARY KEY, job_id TEXT REFERENCES jobs(id), title TEXT NOT NULL, audio_uri TEXT NOT NULL, duration_ms INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS jobs_client_idx ON jobs(client_id);
    CREATE INDEX IF NOT EXISTS evidence_job_idx ON evidence(job_id);
    CREATE INDEX IF NOT EXISTS interventions_job_idx ON interventions(job_id);
    CREATE INDEX IF NOT EXISTS docs_job_idx ON documents(job_id);
    CREATE INDEX IF NOT EXISTS recordings_job_idx ON recordings(job_id);
  `);
  const cols = await db.getAllAsync<{name:string}>('PRAGMA table_info(documents)');
  if (!cols.some(c => c.name === 'local_uri')) await db.execAsync('ALTER TABLE documents ADD COLUMN local_uri TEXT');
  if (!cols.some(c => c.name === 'line_items')) await db.execAsync("ALTER TABLE documents ADD COLUMN line_items TEXT NOT NULL DEFAULT '[]'");
}
export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const stamp = () => new Date().toISOString();
