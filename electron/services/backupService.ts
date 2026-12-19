import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import AdmZip from 'adm-zip';
import type { Archiver, ArchiverOptions } from 'archiver';

const createArchiver = require('archiver') as (
  format: 'zip' | 'tar',
  options?: ArchiverOptions
) => Archiver;
import { dialog } from 'electron';
import type { BrowserWindow } from 'electron';
import { closeDatabase, getDatabase, getDatabasePath, initDatabase } from '../db/database';
import { setAppSetting } from '../db/queries';
import { getStorageRootPath } from './storageService';
import type { IpcResponse } from './storageService';

export interface BackupResult {
  filePath: string;
  lastBackupDate: string;
}

export interface RestoreResult {
  restoredFrom: string;
  restoredFilesCount: number;
}

/**
 * Formats a local timestamp as YYYYMMDD_HHmm for backup filenames.
 */
function formatBackupTimestamp(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_` +
    `${pad(date.getHours())}${pad(date.getMinutes())}`
  );
}

/**
 * Creates a full 1-click .zip backup containing a WAL-safe SQLite snapshot (repoig.db)
 * and the entire digital files folder under storage_root_path.
 */
export async function createFullBackup(
  parentWindow: BrowserWindow | null
): Promise<IpcResponse<BackupResult>> {
  const now = new Date();
  const defaultFileName = `RepoBIG_Backup_${formatBackupTimestamp(now)}.zip`;
  const tempDbPath = path.join(os.tmpdir(), `repoig_backup_${Date.now()}.db`);

  try {
    const saveOptions: Electron.SaveDialogOptions = {
      title: 'Simpan Full Backup RepoBIG (.zip)',
      defaultPath: defaultFileName,
      filters: [{ name: 'Arsip ZIP Backup', extensions: ['zip'] }],
      buttonLabel: 'Simpan Backup',
    };

    const dialogResult = parentWindow
      ? await dialog.showSaveDialog(parentWindow, saveOptions)
      : await dialog.showSaveDialog(saveOptions);

    if (dialogResult.canceled || !dialogResult.filePath) {
      return {
        success: false,
        data: null,
        message: 'Proses backup dibatalkan.',
      };
    }

    const destZipPath = dialogResult.filePath;
    const db = getDatabase();
    await db.backup(tempDbPath);

    const dbBytes = fs.readFileSync(tempDbPath);
    const dbSha256 = crypto.createHash('sha256').update(dbBytes).digest('hex');

    const storageRootPath = getStorageRootPath();
    const manifestJson = JSON.stringify(
      {
        app: 'RepoBIG',
        version: '1.0',
        createdAt: now.toISOString(),
        dbSha256,
      },
      null,
      2
    );

    await new Promise<void>((resolve, reject) => {
      const output = fs.createWriteStream(destZipPath);
      const archive = createArchiver('zip', { zlib: { level: 6 } });

      output.on('close', () => resolve());
      output.on('error', (err: Error) => reject(err));
      archive.on('error', (err: Error) => reject(err));

      archive.pipe(output);
      archive.file(tempDbPath, { name: 'repoig.db' });
      archive.append(manifestJson, { name: 'manifest.json' });

      if (fs.existsSync(storageRootPath)) {
        archive.directory(storageRootPath, 'RepoIG_Files');
      }

      void archive.finalize();
    });

    const isoDate = now.toISOString();
    setAppSetting('last_backup_date', isoDate);

    return {
      success: true,
      data: {
        filePath: destZipPath,
        lastBackupDate: isoDate,
      },
      message: `Full Backup berhasil disimpan ke ${destZipPath}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuat Full Backup.';
    return {
      success: false,
      data: null,
      message,
    };
  } finally {
    if (fs.existsSync(tempDbPath)) {
      try {
        fs.unlinkSync(tempDbPath);
      } catch {
        // Ignore temp file cleanup error
      }
    }
  }
}

/**
 * Validates and restores a full .zip backup into the active SQLite database
 * and configured storage_root_path, creating a pre-restore snapshot first.
 */
export async function restoreFullBackup(
  parentWindow: BrowserWindow | null
): Promise<IpcResponse<RestoreResult>> {
  const dbPath = getDatabasePath();
  const snapshotPath = `${dbPath}.pre-restore.bak`;

  try {
    const openOptions: Electron.OpenDialogOptions = {
      title: 'Pilih File Backup RepoBIG (.zip) untuk Restore',
      properties: ['openFile'],
      filters: [{ name: 'Arsip ZIP Backup', extensions: ['zip'] }],
      buttonLabel: 'Pilih & Restore',
    };

    const dialogResult = parentWindow
      ? await dialog.showOpenDialog(parentWindow, openOptions)
      : await dialog.showOpenDialog(openOptions);

    if (dialogResult.canceled || dialogResult.filePaths.length === 0) {
      return {
        success: false,
        data: null,
        message: 'Proses restore dibatalkan.',
      };
    }

    const zipPath = dialogResult.filePaths[0];
    const zip = new AdmZip(zipPath);
    const entries = zip.getEntries();

    const dbEntry = entries.find((entry) => entry.entryName === 'repoig.db');
    if (!dbEntry || dbEntry.isDirectory) {
      return {
        success: false,
        data: null,
        message: 'File backup tidak valid: tidak ditemukan repoig.db di dalam arsip.',
      };
    }

    for (const entry of entries) {
      const normalized = entry.entryName.replace(/\\/g, '/');
      if (normalized.includes('..') || path.isAbsolute(normalized)) {
        return {
          success: false,
          data: null,
          message: 'File backup ditolak: terdeteksi path tidak aman di dalam arsip.',
        };
      }
    }

    const dbBytes = dbEntry.getData();
    const manifestEntry = entries.find((entry) => entry.entryName === 'manifest.json');
    if (manifestEntry && !manifestEntry.isDirectory) {
      try {
        const manifest = JSON.parse(manifestEntry.getData().toString('utf8')) as {
          dbSha256?: unknown;
        };
        if (typeof manifest.dbSha256 === 'string' && manifest.dbSha256.length > 0) {
          const actualSha256 = crypto.createHash('sha256').update(dbBytes).digest('hex');
          if (actualSha256 !== manifest.dbSha256) {
            return {
              success: false,
              data: null,
              message:
                'Integritas file backup gagal (checksum SHA-256 tidak cocok). Arsip mungkin rusak atau telah diubah.',
            };
          }
        }
      } catch {
        return {
          success: false,
          data: null,
          message: 'File manifest.json pada arsip backup tidak valid atau rusak.',
        };
      }
    }

    const currentStorageRoot = getStorageRootPath();
    if (!fs.existsSync(currentStorageRoot)) {
      fs.mkdirSync(currentStorageRoot, { recursive: true });
    }

    // Create pre-restore snapshot of active DB before overwriting
    if (fs.existsSync(dbPath)) {
      const db = getDatabase();
      await db.backup(snapshotPath);
    }

    closeDatabase();

    // Remove WAL/SHM files before replacing repoig.db
    for (const suffix of ['-wal', '-shm']) {
      const sideFile = `${dbPath}${suffix}`;
      if (fs.existsSync(sideFile)) {
        fs.unlinkSync(sideFile);
      }
    }

    fs.writeFileSync(dbPath, dbBytes);

    // Restore digital files into currentStorageRoot
    let restoredFilesCount = 0;
    const prefix = 'RepoIG_Files/';
    const resolvedStorageRoot = path.resolve(currentStorageRoot);
    const rootWithSep = resolvedStorageRoot.endsWith(path.sep)
      ? resolvedStorageRoot
      : `${resolvedStorageRoot}${path.sep}`;

    for (const entry of entries) {
      const entryName = entry.entryName.replace(/\\/g, '/');
      if (!entryName.startsWith(prefix) || entry.isDirectory) {
        continue;
      }

      const relPath = entryName.slice(prefix.length);
      if (!relPath) {
        continue;
      }

      const targetPath = path.resolve(resolvedStorageRoot, relPath);
      if (!targetPath.startsWith(rootWithSep)) {
        continue;
      }

      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(targetPath, entry.getData());
      restoredFilesCount += 1;
    }

    // Re-open restored DB and preserve this PC's storage_root_path
    initDatabase();
    setAppSetting('storage_root_path', currentStorageRoot);

    return {
      success: true,
      data: {
        restoredFrom: zipPath,
        restoredFilesCount,
      },
      message: `Restore berhasil! Basis data dan ${restoredFilesCount} berkas digital telah dipulihkan.`,
    };
  } catch (error) {
    // Attempt rollback from pre-restore snapshot if DB replacement failed
    try {
      closeDatabase();
      if (fs.existsSync(snapshotPath)) {
        fs.copyFileSync(snapshotPath, dbPath);
      }
      initDatabase();
    } catch {
      // Best-effort rollback
    }

    const message = error instanceof Error ? error.message : 'Gagal melakukan restore backup.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}
