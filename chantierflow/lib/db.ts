import type {SQLiteDatabase} from 'expo-sqlite';
export async function migrate(db:SQLiteDatabase){await db.execAsync(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS clients(id TEXT PRIMARY KEY,name TEXT NOT NULL,phone TEXT,email TEXT,address TEXT,notes TEXT,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,client_id TEXT,title TEXT NOT NULL,address TEXT,status TEXT NOT NULL DEFAULT 'À planifier',scheduled_at TEXT,notes TEXT,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS interventions(id TEXT PRIMARY KEY,job_id TEXT,title TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'À faire',date TEXT,notes TEXT,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY,job_id TEXT,intervention_id TEXT,uri TEXT NOT NULL,caption TEXT,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY,job_id TEXT,kind TEXT NOT NULL,title TEXT NOT NULL,amount REAL,status TEXT NOT NULL DEFAULT 'Brouillon',created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS grants(id TEXT PRIMARY KEY,job_id TEXT,region TEXT NOT NULL,work_type TEXT,status TEXT NOT NULL DEFAULT 'À préparer',checklist TEXT NOT NULL DEFAULT '[]',notes TEXT,created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS jobs_client_idx ON jobs(client_id);
CREATE INDEX IF NOT EXISTS evidence_job_idx ON evidence(job_id);
`)}
export const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const stamp=()=>new Date().toISOString();