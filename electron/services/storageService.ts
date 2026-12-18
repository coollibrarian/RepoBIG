import fs from 'fs';
import { dialog } from 'electron';
import type { BrowserWindow } from 'electron';
import { getDatabasePath, getDefaultStorageRootPath } from '../db/database';
import { getAppSetting, getCollectionStorageBreakdown, setAppSetting } from '../db/queries';
import type { CollectionType } from '../db/queries';

export interface IpcResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}

export interface PillarStorageStats {
  collectionType: CollectionType;
  count: number;
  totalBytes: number;
}

export interface StorageStats {
  storageRootPath: string;
  dbSizeBytes: number;
  totalFilesBytes: number;
  totalCollections: number;
  pillarStats: PillarStorageStats[];
  driveTotalBytes: number;
  driveFreeBytes: number;
  driveUsedPercent: number;
  isStorageWarning: boolean;
  lastBackupDate: string | null;
}

export interface AppSettingsInfo {
  storageRootPath: string;
  lastBackupDate: string | null;
}

const STORAGE_WARNING_THRESHOLD = 80;

/**
 * Resolves the configured storage root path from app_settings with a safe fallback.
 */
export function getStorageRootPath(): string {
  const configured = getAppSetting('storage_root_path');
  if (configured && configured.trim().length > 0) {
    return configured;
  }
  return getDefaultStorageRootPath();
}

/**
 * Returns the current storage and backup settings.
 */
export function getSettingsInfo(): IpcResponse<AppSettingsInfo> {
  try {
    const storageRootPath = getStorageRootPath();
    const lastBackupDate = getAppSetting('last_backup_date');
    return {
      success: true,
      data: {
        storageRootPath,
        lastBackupDate,
      },
      message: 'Pengaturan berhasil dimuat.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat pengaturan.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

/**
 * Opens a Windows folder selection dialog and updates storage_root_path in app_settings.
 */
export async function selectStorageFolder(
  parentWindow: BrowserWindow | null
): Promise<IpcResponse<string>> {
  try {
    const currentPath = getStorageRootPath();
    const dialogOptions: Electron.OpenDialogOptions = {
      title: 'Pilih Folder Lokasi Penyimpanan Koleksi RepoIG',
      defaultPath: fs.existsSync(currentPath) ? currentPath : undefined,
      properties: ['openDirectory', 'createDirectory'],
      buttonLabel: 'Pilih Folder Ini',
    };

    const result = parentWindow
      ? await dialog.showOpenDialog(parentWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      return {
        success: false,
        data: null,
        message: 'Pemilihan folder dibatalkan.',
      };
    }

    const selectedPath = result.filePaths[0];
    fs.mkdirSync(selectedPath, { recursive: true });
    fs.accessSync(selectedPath, fs.constants.W_OK);

    setAppSetting('storage_root_path', selectedPath);

    return {
      success: true,
      data: selectedPath,
      message: 'Lokasi penyimpanan berhasil diperbarui.',
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? `Folder tidak dapat digunakan atau tidak memiliki izin tulis: ${error.message}`
        : 'Gagal memilih folder penyimpanan.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

/**
 * Computes database size, per-pillar collection file sizes, and Windows drive capacity metrics.
 */
export function getStorageStats(): IpcResponse<StorageStats> {
  try {
    const storageRootPath = getStorageRootPath();
    if (!fs.existsSync(storageRootPath)) {
      fs.mkdirSync(storageRootPath, { recursive: true });
    }

    const dbPath = getDatabasePath();
    let dbSizeBytes = 0;
    if (fs.existsSync(dbPath)) {
      dbSizeBytes += fs.statSync(dbPath).size;
    }
    const walPath = `${dbPath}-wal`;
    if (fs.existsSync(walPath)) {
      dbSizeBytes += fs.statSync(walPath).size;
    }

    const breakdown = getCollectionStorageBreakdown();
    const statfs = fs.statfsSync(storageRootPath);
    const driveTotalBytes = Number(statfs.bsize) * Number(statfs.blocks);
    const driveFreeBytes = Number(statfs.bsize) * Number(statfs.bavail);
    const driveUsedBytes = Math.max(0, driveTotalBytes - driveFreeBytes);
    const driveUsedPercent =
      driveTotalBytes > 0 ? Math.round((driveUsedBytes / driveTotalBytes) * 100) : 0;

    const lastBackupDate = getAppSetting('last_backup_date');

    return {
      success: true,
      data: {
        storageRootPath,
        dbSizeBytes,
        totalFilesBytes: breakdown.totalFilesBytes,
        totalCollections: breakdown.totalCollections,
        pillarStats: breakdown.pillarStats,
        driveTotalBytes,
        driveFreeBytes,
        driveUsedPercent,
        isStorageWarning: driveUsedPercent > STORAGE_WARNING_THRESHOLD,
        lastBackupDate,
      },
      message: 'Statistik penyimpanan berhasil dimuat.',
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Gagal menghitung statistik penyimpanan.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}
