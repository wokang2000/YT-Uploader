import Database from 'better-sqlite3';
import * as path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'videos.db');

let _db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.exec(`
      CREATE TABLE IF NOT EXISTS videos (
        id          TEXT PRIMARY KEY,
        script      TEXT NOT NULL,
        hook        TEXT,
        key_facts   TEXT,
        cta         TEXT,
        keywords    TEXT NOT NULL,
        video_url   TEXT,
        status      TEXT NOT NULL DEFAULT 'processing',
        created_at  INTEGER NOT NULL
      )
    `);
  }
  return _db;
}

export interface VideoRecord {
  id: string;
  script: string;
  hook: string | null;
  key_facts: string | null;
  cta: string | null;
  keywords: string;   // JSON array string
  video_url: string | null;
  status: 'processing' | 'done' | 'error';
  created_at: number; // unix timestamp ms
}

export function insertVideo(params: {
  id: string;
  script: string;
  hook: string;
  keyFacts: string;
  cta: string;
  keywords: string[];
}): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO videos (id, script, hook, key_facts, cta, keywords, status, created_at)
    VALUES (@id, @script, @hook, @keyFacts, @cta, @keywords, 'processing', @createdAt)
  `).run({
    id: params.id,
    script: params.script,
    hook: params.hook,
    keyFacts: params.keyFacts,
    cta: params.cta,
    keywords: JSON.stringify(params.keywords),
    createdAt: Date.now(),
  });
}

export function updateVideoComplete(id: string, videoUrl: string): void {
  getDb().prepare(`
    UPDATE videos SET status = 'done', video_url = ? WHERE id = ?
  `).run(videoUrl, id);
}

export function updateVideoError(id: string): void {
  getDb().prepare(`
    UPDATE videos SET status = 'error' WHERE id = ?
  `).run(id);
}

export function listVideos(): VideoRecord[] {
  return getDb().prepare(`
    SELECT * FROM videos ORDER BY created_at DESC
  `).all() as VideoRecord[];
}

export function getVideo(id: string): VideoRecord | undefined {
  return getDb().prepare(`
    SELECT * FROM videos WHERE id = ?
  `).get(id) as VideoRecord | undefined;
}
