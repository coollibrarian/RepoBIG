import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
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

export interface SelectedFileInfo {
  sourcePath: string;
  fileName: string;
  fileSizeBytes: number;
}

export interface OpenedFileData {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface ProfilePhotoData {
  relativePath: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  dataUrl: string;
}

const STORAGE_WARNING_THRESHOLD = 80;
export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'] as const;
export const ALLOWED_PROFILE_PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;
export const PROFILE_PHOTO_FOLDER = 'profile_photos';
export const THUMBNAIL_CACHE_FOLDER = '.thumbnails';
export const THUMBNAIL_MAX_BYTES = 350 * 1024; // 350 KB per cached cover thumbnail
export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TYPE_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/**
 * Sanitizes a filename by stripping path segments and illegal Windows characters.
 */
export function sanitizeFileName(rawName: string): string {
  const baseName = path.basename(rawName);
  const ext = path.extname(baseName).toLowerCase();
  const stem = path.basename(baseName, path.extname(baseName));

  const cleanedStem = stem
    .replace(/\.\.+/g, '-')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, '_')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');

  const safeStem = cleanedStem.length > 0 ? cleanedStem : 'dokumen';
  return `${safeStem}${ext}`;
}

/**
 * Resolves a relative storage path and verifies it stays strictly inside storageRootPath.
 */
export function resolveSafeStorageFile(relativePath: string): string {
  const rootPath = path.resolve(getStorageRootPath());
  const normalizedRel = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const resolved = path.resolve(rootPath, normalizedRel);
  const rootWithSep = rootPath.endsWith(path.sep) ? rootPath : `${rootPath}${path.sep}`;

  if (!resolved.startsWith(rootWithSep)) {
    throw new Error('Akses file ditolak: path berada di luar folder penyimpanan.');
  }

  return resolved;
}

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
      title: 'Pilih Folder Lokasi Penyimpanan Koleksi RepoBIG',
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

/**
 * Opens a Windows file dialog to pick a whitelisted PDF or map image file.
 */
export async function selectAttachmentFile(
  parentWindow: BrowserWindow | null
): Promise<IpcResponse<SelectedFileInfo>> {
  try {
    const dialogOptions: Electron.OpenDialogOptions = {
      title: 'Pilih Berkas Digital (PDF / Gambar Peta)',
      properties: ['openFile'],
      filters: [
        {
          name: 'Dokumen & Peta (PDF, JPG, PNG, WebP)',
          extensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
        },
      ],
    };

    const result = parentWindow
      ? await dialog.showOpenDialog(parentWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      return {
        success: false,
        data: null,
        message: 'Pemilihan berkas dibatalkan.',
      };
    }

    const sourcePath = result.filePaths[0];
    const ext = path.extname(sourcePath).toLowerCase();
    if (!ALLOWED_FILE_EXTENSIONS.includes(ext as (typeof ALLOWED_FILE_EXTENSIONS)[number])) {
      return {
        success: false,
        data: null,
        message: 'Format berkas tidak didukung. Gunakan PDF, JPG, PNG, atau WebP.',
      };
    }

    const stat = fs.statSync(sourcePath);
    return {
      success: true,
      data: {
        sourcePath,
        fileName: path.basename(sourcePath),
        fileSizeBytes: stat.size,
      },
      message: 'Berkas berhasil dipilih.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memilih berkas.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

/**
 * Copies a validated local file into <storage_root_path>/<TYPE>/<YEAR>/<sanitized_filename>.
 */
export function copyAttachmentToStorage(
  sourceFilePath: string,
  collectionType: CollectionType,
  publishYear: number | null
): { relativePath: string; fileSizeBytes: number } {
  if (!fs.existsSync(sourceFilePath)) {
    throw new Error('Berkas sumber tidak ditemukan.');
  }

  const ext = path.extname(sourceFilePath).toLowerCase();
  if (!ALLOWED_FILE_EXTENSIONS.includes(ext as (typeof ALLOWED_FILE_EXTENSIONS)[number])) {
    throw new Error('Ekstensi berkas tidak diizinkan. Gunakan PDF, JPG, PNG, atau WebP.');
  }

  const storageRoot = path.resolve(getStorageRootPath());
  const yearFolder =
    typeof publishYear === 'number' && !Number.isNaN(publishYear)
      ? String(publishYear)
      : 'Tanpa_Tahun';
  const targetDir = path.join(storageRoot, collectionType, yearFolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const sanitizedName = sanitizeFileName(path.basename(sourceFilePath));
  const stem = path.basename(sanitizedName, ext);
  let finalName = sanitizedName;
  let destPath = path.join(targetDir, finalName);
  let counter = 1;

  while (fs.existsSync(destPath)) {
    finalName = `${stem}_${counter}${ext}`;
    destPath = path.join(targetDir, finalName);
    counter += 1;
  }

  fs.copyFileSync(sourceFilePath, destPath);
  const stat = fs.statSync(destPath);
  const relativePath = path.posix.join(collectionType, yearFolder, finalName);

  return {
    relativePath,
    fileSizeBytes: stat.size,
  };
}

/**
 * Safely deletes a stored file inside storageRootPath if it exists.
 */
export function deleteStorageFile(relativePath: string | null): void {
  if (!relativePath || relativePath.trim().length === 0) {
    return;
  }
  try {
    const resolvedPath = resolveSafeStorageFile(relativePath);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  } catch {
    // Ignore cleanup errors for missing or invalid paths
  }
}

/**
 * Safely reads a stored digital file for the Built-in Viewer.
 */
export function openStorageFile(relativePath: string): IpcResponse<OpenedFileData> {
  try {
    const resolvedPath = resolveSafeStorageFile(relativePath);
    if (!fs.existsSync(resolvedPath)) {
      return {
        success: false,
        data: null,
        message: 'Berkas digital tidak ditemukan di folder penyimpanan.',
      };
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const mimeType = MIME_TYPE_MAP[ext];
    if (!mimeType) {
      return {
        success: false,
        data: null,
        message: 'Format berkas tidak didukung oleh Built-in Viewer.',
      };
    }

    const buffer = fs.readFileSync(resolvedPath);
    return {
      success: true,
      data: {
        fileName: path.basename(resolvedPath),
        mimeType,
        bytes: new Uint8Array(buffer),
      },
      message: 'Berkas berhasil dibuka.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuka berkas.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

/**
 * Sanitizes a user ID so it can safely be used as a filename prefix.
 */
export function sanitizeUserKey(userId: string): string {
  const cleaned = userId
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : 'user';
}

/**
 * Ensures the local profile_photos folder exists inside storage_root_path and returns its absolute path.
 */
export function ensureProfilePhotoDirectory(): string {
  const storageRoot = path.resolve(getStorageRootPath());
  const photoDir = path.join(storageRoot, PROFILE_PHOTO_FOLDER);
  fs.mkdirSync(photoDir, { recursive: true });
  return photoDir;
}

function isUserPhotoFileName(fileName: string, safeKey: string): boolean {
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_PROFILE_PHOTO_EXTENSIONS.includes(ext as (typeof ALLOWED_PROFILE_PHOTO_EXTENSIONS)[number])) {
    return false;
  }
  const stem = path.basename(fileName, path.extname(fileName));
  return stem === safeKey || stem.startsWith(`${safeKey}_`);
}

function findUserProfilePhotoFiles(photoDir: string, safeKey: string): string[] {
  if (!fs.existsSync(photoDir)) {
    return [];
  }
  return fs
    .readdirSync(photoDir)
    .filter((entry) => isUserPhotoFileName(entry, safeKey))
    .map((entry) => {
      const fullPath = path.join(photoDir, entry);
      let mtimeMs = 0;
      try {
        mtimeMs = fs.statSync(fullPath).mtimeMs;
      } catch {
        mtimeMs = 0;
      }
      return { entry, mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .map((item) => item.entry);
}

/**
 * Deletes every previous profile photo file for a given user except the file to keep.
 */
export function removeOldUserProfilePhotos(
  photoDir: string,
  safeKey: string,
  keepFileName?: string
): number {
  let deletedCount = 0;
  const existing = findUserProfilePhotoFiles(photoDir, safeKey);
  for (const fileName of existing) {
    if (keepFileName && fileName === keepFileName) {
      continue;
    }
    const targetPath = path.join(photoDir, fileName);
    try {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
        deletedCount += 1;
      }
    } catch {
      // Ignore cleanup error for locked or already-removed file
    }
  }
  return deletedCount;
}

function buildProfilePhotoData(fileName: string, fullPath: string): ProfilePhotoData {
  const ext = path.extname(fileName).toLowerCase();
  const mimeType = MIME_TYPE_MAP[ext] ?? 'image/jpeg';
  const buffer = fs.readFileSync(fullPath);
  const relativePath = path.posix.join(PROFILE_PHOTO_FOLDER, fileName);
  return {
    relativePath,
    fileName,
    fileSizeBytes: buffer.byteLength,
    mimeType,
    dataUrl: `data:${mimeType};base64,${buffer.toString('base64')}`,
  };
}

/**
 * Saves a profile photo from a local source path into profile_photos/ and
 * automatically deletes any previous local photo belonging to the same user.
 */
export function saveProfilePhotoFromPath(
  sourcePath: string,
  userId: string
): IpcResponse<ProfilePhotoData> {
  try {
    if (!userId || userId.trim().length === 0) {
      return {
        success: false,
        data: null,
        message: 'ID pengguna tidak valid.',
      };
    }

    if (!fs.existsSync(sourcePath)) {
      return {
        success: false,
        data: null,
        message: 'Berkas foto tidak ditemukan.',
      };
    }

    const ext = path.extname(sourcePath).toLowerCase();
    if (!ALLOWED_PROFILE_PHOTO_EXTENSIONS.includes(ext as (typeof ALLOWED_PROFILE_PHOTO_EXTENSIONS)[number])) {
      return {
        success: false,
        data: null,
        message: 'Format foto tidak didukung. Gunakan JPG, JPEG, PNG, atau WebP.',
      };
    }

    const stat = fs.statSync(sourcePath);
    if (stat.size <= 0) {
      return {
        success: false,
        data: null,
        message: 'Berkas foto kosong atau rusak.',
      };
    }
    if (stat.size > PROFILE_PHOTO_MAX_BYTES) {
      return {
        success: false,
        data: null,
        message: 'Ukuran foto melebihi batas maksimal 5 MB. Silakan pilih foto yang lebih kecil.',
      };
    }

    const safeKey = sanitizeUserKey(userId);
    const photoDir = ensureProfilePhotoDirectory();

    const stamp = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const finalName = `${safeKey}_${stamp}${ext}`;
    const destPath = path.join(photoDir, finalName);

    fs.copyFileSync(sourcePath, destPath);
    removeOldUserProfilePhotos(photoDir, safeKey, finalName);

    const data = buildProfilePhotoData(finalName, destPath);
    return {
      success: true,
      data,
      message: 'Foto profil berhasil diperbarui. Foto lama otomatis dihapus dari penyimpanan lokal.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menyimpan foto profil.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

/**
 * Opens a Windows file dialog to pick a profile photo (JPG/PNG/WebP, max 5 MB),
 * stores it locally in profile_photos/, and removes any previous photo for the user.
 */
export async function uploadProfilePhoto(
  parentWindow: BrowserWindow | null,
  userId: string
): Promise<IpcResponse<ProfilePhotoData>> {
  try {
    if (!userId || userId.trim().length === 0) {
      return {
        success: false,
        data: null,
        message: 'ID pengguna tidak valid.',
      };
    }

    const dialogOptions: Electron.OpenDialogOptions = {
      title: 'Pilih Foto Profil (Maks. 5 MB)',
      properties: ['openFile'],
      filters: [
        {
          name: 'Gambar Profil (JPG, PNG, WebP)',
          extensions: ['jpg', 'jpeg', 'png', 'webp'],
        },
      ],
    };

    const result = parentWindow
      ? await dialog.showOpenDialog(parentWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      return {
        success: false,
        data: null,
        message: 'Pemilihan foto dibatalkan.',
      };
    }

    return saveProfilePhotoFromPath(result.filePaths[0], userId);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mengunggah foto profil.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

/**
 * Loads the latest local profile photo for a given user from profile_photos/.
 */
export function getProfilePhoto(userId: string): IpcResponse<ProfilePhotoData | null> {
  try {
    if (!userId || userId.trim().length === 0) {
      return {
        success: true,
        data: null,
        message: 'Belum ada foto profil.',
      };
    }

    const safeKey = sanitizeUserKey(userId);
    const photoDir = ensureProfilePhotoDirectory();
    const files = findUserProfilePhotoFiles(photoDir, safeKey);

    if (files.length === 0) {
      return {
        success: true,
        data: null,
        message: 'Belum ada foto profil.',
      };
    }

    const latestFileName = files[0];
    const resolvedPath = resolveSafeStorageFile(path.posix.join(PROFILE_PHOTO_FOLDER, latestFileName));
    if (!fs.existsSync(resolvedPath)) {
      return {
        success: true,
        data: null,
        message: 'Belum ada foto profil.',
      };
    }

    return {
      success: true,
      data: buildProfilePhotoData(latestFileName, resolvedPath),
      message: 'Foto profil berhasil dimuat.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat foto profil.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}

function getThumbnailFilePath(relativePath: string): string {
  const storageRoot = path.resolve(getStorageRootPath());
  const thumbDir = path.join(storageRoot, THUMBNAIL_CACHE_FOLDER);
  const hash = crypto.createHash('sha256').update(relativePath.replace(/\\/g, '/')).digest('hex');
  return path.join(thumbDir, `${hash}.jpg`);
}

/**
 * Reads a persistently cached cover thumbnail JPEG from <storage_root_path>/.thumbnails/.
 * Returns null if not yet cached.
 */
export function getCoverThumbnail(relativePath: string): IpcResponse<string | null> {
  try {
    if (!relativePath || relativePath.trim().length === 0) {
      return { success: true, data: null, message: 'Path kosong.' };
    }
    const thumbPath = getThumbnailFilePath(relativePath);
    if (!fs.existsSync(thumbPath)) {
      return { success: true, data: null, message: 'Thumbnail belum tersedia.' };
    }
    const buffer = fs.readFileSync(thumbPath);
    if (buffer.byteLength === 0) {
      return { success: true, data: null, message: 'Thumbnail kosong.' };
    }
    return {
      success: true,
      data: `data:image/jpeg;base64,${buffer.toString('base64')}`,
      message: 'Thumbnail berhasil dimuat dari cache disk.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat thumbnail.';
    return { success: false, data: null, message };
  }
}

/**
 * Persists a compact cover thumbnail JPEG data URL under <storage_root_path>/.thumbnails/.
 */
export function saveCoverThumbnail(relativePath: string, dataUrl: string): IpcResponse<boolean> {
  try {
    if (!relativePath || !dataUrl.startsWith('data:image/jpeg;base64,')) {
      return { success: false, data: false, message: 'Format thumbnail tidak valid.' };
    }
    const base64 = dataUrl.slice('data:image/jpeg;base64,'.length);
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.byteLength === 0 || buffer.byteLength > THUMBNAIL_MAX_BYTES) {
      return { success: false, data: false, message: 'Ukuran thumbnail melebihi batas.' };
    }
    const storageRoot = path.resolve(getStorageRootPath());
    const thumbDir = path.join(storageRoot, THUMBNAIL_CACHE_FOLDER);
    fs.mkdirSync(thumbDir, { recursive: true });
    fs.writeFileSync(getThumbnailFilePath(relativePath), buffer);
    return { success: true, data: true, message: 'Thumbnail disimpan ke cache disk.' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menyimpan thumbnail.';
    return { success: false, data: false, message };
  }
}

/**
 * Deletes all local profile photo files belonging to a given user.
 */
export function deleteProfilePhoto(userId: string): IpcResponse<boolean> {
  try {
    if (!userId || userId.trim().length === 0) {
      return {
        success: false,
        data: false,
        message: 'ID pengguna tidak valid.',
      };
    }

    const safeKey = sanitizeUserKey(userId);
    const photoDir = ensureProfilePhotoDirectory();
    removeOldUserProfilePhotos(photoDir, safeKey);

    return {
      success: true,
      data: true,
      message: 'Foto profil berhasil dihapus dari penyimpanan lokal.',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menghapus foto profil.';
    return {
      success: false,
      data: false,
      message,
    };
  }
}
