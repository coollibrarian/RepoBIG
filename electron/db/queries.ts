import { getDatabase } from './database';

export type CollectionType = 'PETA' | 'SERI_BIG' | 'KARYA_STAF' | 'EBOOK_OA';

export interface PillarStatRow {
  collectionType: CollectionType;
  count: number;
  totalBytes: number;
}

interface RawSettingRow {
  value: string;
}

interface RawPillarStatRow {
  collection_type: CollectionType;
  count: number;
  total_bytes: number | null;
}

/**
 * Reads a setting value from app_settings by key.
 */
export function getAppSetting(key: string): string | null {
  try {
    const db = getDatabase();
    const stmt = db.prepare('SELECT value FROM app_settings WHERE key = ?');
    const row = stmt.get(key) as RawSettingRow | undefined;
    return row ? row.value : null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to read setting "${key}": ${message}`);
  }
}

/**
 * Inserts or updates a setting value in app_settings.
 */
export function setAppSetting(key: string, value: string): void {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO app_settings (key, value)
      VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
    stmt.run(key, value);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to save setting "${key}": ${message}`);
  }
}

/**
 * Aggregates collection counts and total file sizes grouped by collection pillar.
 */
export function getCollectionStorageBreakdown(): {
  totalCollections: number;
  totalFilesBytes: number;
  pillarStats: PillarStatRow[];
} {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT
        collection_type,
        COUNT(*) AS count,
        COALESCE(SUM(file_size_bytes), 0) AS total_bytes
      FROM collections
      GROUP BY collection_type
    `);
    const rows = stmt.all() as RawPillarStatRow[];

    const pillars: CollectionType[] = ['PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA'];
    const rowMap = new Map<CollectionType, RawPillarStatRow>();
    for (const row of rows) {
      rowMap.set(row.collection_type, row);
    }

    let totalCollections = 0;
    let totalFilesBytes = 0;

    const pillarStats: PillarStatRow[] = pillars.map((pillar) => {
      const match = rowMap.get(pillar);
      const count = match ? Number(match.count) : 0;
      const totalBytes = match ? Number(match.total_bytes ?? 0) : 0;
      totalCollections += count;
      totalFilesBytes += totalBytes;
      return {
        collectionType: pillar,
        count,
        totalBytes,
      };
    });

    return {
      totalCollections,
      totalFilesBytes,
      pillarStats,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to query collection storage breakdown: ${message}`);
  }
}
