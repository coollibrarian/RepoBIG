import { describe, expect, it } from 'vitest';
import { formatBytes, STORAGE_WARNING_THRESHOLD } from '../../src/utils/formatters';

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
