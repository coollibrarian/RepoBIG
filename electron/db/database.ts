import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { app } from 'electron';

let dbInstance: Database.Database | null = null;

/**
 * Returns the absolute path to the SQLite database file inside Electron userData.
 */
export function getDatabasePath(): string {
  return path.join(app.getPath('userData'), 'repoig.db');
}

/**
 * Returns the default root directory for digital collection files.
 */
export function getDefaultStorageRootPath(): string {
  return path.join(app.getPath('userData'), 'RepoIG_Files');
}

/**
 * Initializes the SQLite connection, enables WAL mode, creates required tables,
 * and ensures default app_settings values exist.
 */
export function initDatabase(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    const userDataDir = app.getPath('userData');
    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }

    const dbPath = getDatabasePath();
    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    db.exec(`
      CREATE TABLE IF NOT EXISTS collections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        collection_type TEXT NOT NULL CHECK (collection_type IN ('PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA')),
        title TEXT NOT NULL,
        author_or_creator TEXT,
        publisher TEXT,
        publish_year INTEGER,
        call_number TEXT,
        ddc_code TEXT,
        subject_or_region TEXT,
        physical_desc TEXT,
        rda_content_type TEXT,
        rda_media_type TEXT,
        rda_carrier_type TEXT,
        file_path TEXT,
        file_size_bytes INTEGER DEFAULT 0,
        external_url TEXT,
        extra_metadata TEXT DEFAULT '{}',
        notes TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_collections_type ON collections(collection_type);
      CREATE INDEX IF NOT EXISTS idx_collections_title ON collections(title);
      CREATE INDEX IF NOT EXISTS idx_collections_year ON collections(publish_year);

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_email TEXT NOT NULL DEFAULT '',
        actor_role TEXT NOT NULL DEFAULT 'guest',
        action TEXT NOT NULL,
        target TEXT NOT NULL DEFAULT '',
        details TEXT NOT NULL DEFAULT '',
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
    `);

    const defaultStoragePath = getDefaultStorageRootPath();
    const insertDefaultSetting = db.prepare(
      'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)'
    );
    insertDefaultSetting.run('storage_root_path', defaultStoragePath);

    if (!fs.existsSync(defaultStoragePath)) {
      fs.mkdirSync(defaultStoragePath, { recursive: true });
    }

    dbInstance = db;
    return db;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown database error';
    throw new Error(`Failed to initialize SQLite database: ${message}`);
  }
}

/**
 * Returns the active SQLite database instance, initializing it if needed.
 */
export function getDatabase(): Database.Database {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

/**
 * Closes the active SQLite database connection cleanly.
 */
export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
