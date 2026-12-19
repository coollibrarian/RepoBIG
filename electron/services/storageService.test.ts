import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatBytes, STORAGE_WARNING_THRESHOLD } from '../../src/utils/formatters';

let mockStorageRoot = '';

vi.mock('electron', () => ({
  dialog: {
    showOpenDialog: vi.fn(),
  },
}));

vi.mock('../db/database', () => ({
  getDatabasePath: () => path.join(mockStorageRoot, 'mock.db'),
  getDefaultStorageRootPath: () => mockStorageRoot,
}));

vi.mock('../db/queries', () => ({
  getAppSetting: (key: string) => (key === 'storage_root_path' ? mockStorageRoot : null),
  getCollectionStorageBreakdown: () => ({
    totalFilesBytes: 0,
    totalCollections: 0,
    pillarStats: [],
  }),
  setAppSetting: vi.fn(),
}));

import {
  deleteProfilePhoto,
  getProfilePhoto,
  PROFILE_PHOTO_FOLDER,
  PROFILE_PHOTO_MAX_BYTES,
  saveProfilePhotoFromPath,
} from './storageService';

/**
 * Pure copy of filename sanitization logic for unit testing without Electron runtime.
 */
function sanitizeFileName(rawName: string): string {
  const normalized = rawName.replace(/\\/g, '/');
  const baseName = normalized.split('/').pop() ?? rawName;
  const lastDot = baseName.lastIndexOf('.');
  const ext = lastDot > 0 ? baseName.slice(lastDot).toLowerCase() : '';
  const stem = lastDot > 0 ? baseName.slice(0, lastDot) : baseName;

  const cleanedStem = stem
    .replace(/\.\.+/g, '-')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, '_')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');

  const safeStem = cleanedStem.length > 0 ? cleanedStem : 'dokumen';
  return `${safeStem}${ext}`;
}

describe('storageService & formatter utilities', () => {
  it('sanitizes dangerous path traversal and illegal Windows filename characters', () => {
    expect(sanitizeFileName('../../etc/passwd.pdf')).toBe('passwd.pdf');
    expect(sanitizeFileName('peta:cibinong*?<>|.pdf')).toBe('peta-cibinong.pdf');
    expect(sanitizeFileName('Peta RBI 1209-143.JPG')).toBe('Peta_RBI_1209-143.jpg');
  });

  it('formats byte sizes accurately across B, KB, MB, and GB', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(15 * 1024 * 1024 * 1024)).toBe('15 GB');
  });

  it('defines storage warning threshold at 80 percent', () => {
    expect(STORAGE_WARNING_THRESHOLD).toBe(80);
    expect(81 > STORAGE_WARNING_THRESHOLD).toBe(true);
    expect(80 > STORAGE_WARNING_THRESHOLD).toBe(false);
  });
});

describe('local profile photo storage & auto-cleanup', () => {
  let tempSourceDir = '';

  beforeEach(() => {
    mockStorageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'repobig-photo-root-'));
    tempSourceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'repobig-photo-src-'));
  });

  afterEach(() => {
    fs.rmSync(mockStorageRoot, { recursive: true, force: true });
    fs.rmSync(tempSourceDir, { recursive: true, force: true });
  });

  it('creates profile_photos folder and rejects photos larger than 5 MB', () => {
    const oversizedPath = path.join(tempSourceDir, 'big.png');
    fs.writeFileSync(oversizedPath, Buffer.alloc(PROFILE_PHOTO_MAX_BYTES + 1, 1));

    const result = saveProfilePhotoFromPath(oversizedPath, 'user-123');
    expect(result.success).toBe(false);
    expect(result.message).toContain('5 MB');
  });

  it('automatically deletes previous local photo on every update (even across formats)', () => {
    const photoDir = path.join(mockStorageRoot, PROFILE_PHOTO_FOLDER);
    const firstSrc = path.join(tempSourceDir, 'avatar1.png');
    const secondSrc = path.join(tempSourceDir, 'avatar2.jpg');
    const thirdSrc = path.join(tempSourceDir, 'avatar3.webp');

    fs.writeFileSync(firstSrc, Buffer.from('fake-png-1'));
    fs.writeFileSync(secondSrc, Buffer.from('fake-jpg-2'));
    fs.writeFileSync(thirdSrc, Buffer.from('fake-webp-3'));

    // Upload 1st photo
    const upload1 = saveProfilePhotoFromPath(firstSrc, 'user-abc');
    expect(upload1.success).toBe(true);
    expect(fs.existsSync(photoDir)).toBe(true);
    expect(fs.readdirSync(photoDir)).toEqual([upload1.data!.fileName]);

    // Upload 2nd photo -> 1st photo must be deleted automatically
    const upload2 = saveProfilePhotoFromPath(secondSrc, 'user-abc');
    expect(upload2.success).toBe(true);
    expect(fs.readdirSync(photoDir)).toEqual([upload2.data!.fileName]);
    expect(fs.existsSync(path.join(photoDir, upload1.data!.fileName))).toBe(false);

    // Upload 3rd photo -> 2nd photo must be deleted automatically
    const upload3 = saveProfilePhotoFromPath(thirdSrc, 'user-abc');
    expect(upload3.success).toBe(true);
    expect(fs.readdirSync(photoDir)).toEqual([upload3.data!.fileName]);
    expect(fs.existsSync(path.join(photoDir, upload2.data!.fileName))).toBe(false);

    // Another user's photo must not be affected
    const otherUpload = saveProfilePhotoFromPath(firstSrc, 'user-xyz');
    expect(otherUpload.success).toBe(true);
    expect(fs.readdirSync(photoDir)).toHaveLength(2);

    // Reading returns latest photo
    const loaded = getProfilePhoto('user-abc');
    expect(loaded.success).toBe(true);
    expect(loaded.data?.fileName).toBe(upload3.data!.fileName);

    // Deleting removes only user-abc's photo
    const deleted = deleteProfilePhoto('user-abc');
    expect(deleted.success).toBe(true);
    expect(fs.readdirSync(photoDir)).toEqual([otherUpload.data!.fileName]);
  });
});
