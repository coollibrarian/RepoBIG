import fs from 'fs';
import { getDatabase, getDatabasePath } from '../db/database';
import { getStorageRootPath } from './storageService';

interface ServiceResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}

export interface MaintenanceReport {
  integrityResult: string;
  isHealthy: boolean;
  dbPath: string;
  dbSizeBytes: number;
  walSizeBytes: number;
  snapshotExists: boolean;
  snapshotSizeBytes: number;
  storageRootPath: string;
  storageRootExists: boolean;
  collectionsCount: number;
  auditLogsCount: number;
  checkedAt: string;
}

function getFileSizeSafe(filePath: string): number {
  try {
    return fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
  } catch {
    return 0;
  }
}

/**
 * Runs SQLite PRAGMA integrity_check and collects local database health diagnostics.
 */
export function runDatabaseIntegrityCheck(): ServiceResponse<MaintenanceReport> {
  try {
    const db = getDatabase();
    const dbPath = getDatabasePath();
    const walPath = `${dbPath}-wal`;
    const snapshotPath = `${dbPath}.pre-restore.bak`;
    const storageRootPath = getStorageRootPath();

    const integrityRow = db.pragma('integrity_check', { simple: true }) as string;
    const integrityResult = String(integrityRow || 'unknown');
    const isHealthy = integrityResult.toLowerCase() === 'ok';

    const collectionsCountRow = db
      .prepare('SELECT COUNT(*) AS count FROM collections')
      .get() as { count: number };
    const auditLogsCountRow = db
      .prepare('SELECT COUNT(*) AS count FROM audit_logs')
      .get() as { count: number };

    return {
      success: true,
      data: {
        integrityResult,
        isHealthy,
        dbPath,
        dbSizeBytes: getFileSizeSafe(dbPath),
        walSizeBytes: getFileSizeSafe(walPath),
        snapshotExists: fs.existsSync(snapshotPath),
        snapshotSizeBytes: getFileSizeSafe(snapshotPath),
        storageRootPath,
        storageRootExists: fs.existsSync(storageRootPath),
        collectionsCount: collectionsCountRow.count,
        auditLogsCount: auditLogsCountRow.count,
        checkedAt: new Date().toISOString(),
      },
      message: isHealthy
        ? 'Integritas database SQLite baik (OK).'
        : `Peringatan integritas database: ${integrityResult}`,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? error.message : 'Gagal menjalankan pemeriksaan integritas.',
    };
  }
}
