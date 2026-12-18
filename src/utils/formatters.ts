import type { CollectionType } from '@/types/ipc';

export const STORAGE_WARNING_THRESHOLD = 80;

export const COLLECTION_TYPE_LABELS: Record<CollectionType, string> = {
  PETA: 'Peta / Kartografi',
  SERI_BIG: 'Terbitan Seri BIG',
  KARYA_STAF: 'Karya Ilmiah Staf',
  EBOOK_OA: 'E-Book Open Access',
};

/**
 * Formats a byte count into a human-readable string (B, KB, MB, GB, TB).
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);

  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}

/**
 * Formats an ISO date string into an Indonesian localized date-time label.
 */
export function formatDateTimeId(isoDate: string | null): string {
  if (!isoDate) {
    return 'Belum pernah dilakukan';
  }

  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}
