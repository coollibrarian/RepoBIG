import { getDatabase } from './database';

export type CollectionType = 'PETA' | 'SERI_BIG' | 'KARYA_STAF' | 'EBOOK_OA';

export interface PillarStatRow {
  collectionType: CollectionType;
  count: number;
  totalBytes: number;
}

export interface CollectionRecord {
  id: number;
  collection_type: CollectionType;
  title: string;
  author_or_creator: string | null;
  publisher: string | null;
  publish_year: number | null;
  call_number: string | null;
  ddc_code: string | null;
  subject_or_region: string | null;
  physical_desc: string | null;
  rda_content_type: string | null;
  rda_media_type: string | null;
  rda_carrier_type: string | null;
  file_path: string | null;
  file_size_bytes: number;
  external_url: string | null;
  extra_metadata: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CollectionWriteData {
  collection_type: CollectionType;
  title: string;
  author_or_creator: string | null;
  publisher: string | null;
  publish_year: number | null;
  call_number: string | null;
  ddc_code: string | null;
  subject_or_region: string | null;
  physical_desc: string | null;
  rda_content_type: string | null;
  rda_media_type: string | null;
  rda_carrier_type: string | null;
  file_path: string | null;
  file_size_bytes: number;
  external_url: string | null;
  extra_metadata: string;
  notes: string | null;
}

export interface CollectionFilterParams {
  search?: string;
  collectionType?: CollectionType | 'ALL';
  publishYear?: number | null;
  scale?: string;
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

/**
 * Lists collections matching optional search and filter criteria, ordered by latest update.
 */
export function listCollections(filter: CollectionFilterParams = {}): CollectionRecord[] {
  try {
    const db = getDatabase();
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (filter.collectionType && filter.collectionType !== 'ALL') {
      clauses.push('collection_type = ?');
      params.push(filter.collectionType);
    }

    if (typeof filter.publishYear === 'number' && !Number.isNaN(filter.publishYear)) {
      clauses.push('publish_year = ?');
      params.push(filter.publishYear);
    }

    if (filter.scale && filter.scale.trim().length > 0) {
      clauses.push("extra_metadata LIKE ? ESCAPE '\\'");
      const escapedScale = filter.scale.trim().replace(/[%_\\]/g, '\\$&');
      params.push(`%${escapedScale}%`);
    }

    if (filter.search && filter.search.trim().length > 0) {
      const escaped = filter.search.trim().replace(/[%_\\]/g, '\\$&');
      const likeTerm = `%${escaped}%`;
      clauses.push(
        "(title LIKE ? ESCAPE '\\' OR COALESCE(author_or_creator, '') LIKE ? ESCAPE '\\' OR COALESCE(publisher, '') LIKE ? ESCAPE '\\' OR COALESCE(subject_or_region, '') LIKE ? ESCAPE '\\' OR COALESCE(call_number, '') LIKE ? ESCAPE '\\' OR COALESCE(ddc_code, '') LIKE ? ESCAPE '\\' OR extra_metadata LIKE ? ESCAPE '\\')"
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const stmt = db.prepare(`
      SELECT *
      FROM collections
      ${whereClause}
      ORDER BY updated_at DESC, id DESC
    `);

    return stmt.all(...params) as CollectionRecord[];
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to list collections: ${message}`);
  }
}

/**
 * Retrieves a single collection record by its primary key ID.
 */
export function getCollectionById(id: number): CollectionRecord | null {
  try {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM collections WHERE id = ?');
    const row = stmt.get(id) as CollectionRecord | undefined;
    return row ?? null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to retrieve collection #${id}: ${message}`);
  }
}

/**
 * Inserts a new collection record into SQLite and returns the created row.
 */
export function createCollection(data: CollectionWriteData): CollectionRecord {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO collections (
        collection_type,
        title,
        author_or_creator,
        publisher,
        publish_year,
        call_number,
        ddc_code,
        subject_or_region,
        physical_desc,
        rda_content_type,
        rda_media_type,
        rda_carrier_type,
        file_path,
        file_size_bytes,
        external_url,
        extra_metadata,
        notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.collection_type,
      data.title,
      data.author_or_creator,
      data.publisher,
      data.publish_year,
      data.call_number,
      data.ddc_code,
      data.subject_or_region,
      data.physical_desc,
      data.rda_content_type,
      data.rda_media_type,
      data.rda_carrier_type,
      data.file_path,
      data.file_size_bytes,
      data.external_url,
      data.extra_metadata,
      data.notes
    );

    const created = getCollectionById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Inserted record could not be retrieved.');
    }
    return created;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to create collection: ${message}`);
  }
}

/**
 * Updates an existing collection record in SQLite and returns the updated row.
 */
export function updateCollection(id: number, data: CollectionWriteData): CollectionRecord | null {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE collections
      SET
        collection_type = ?,
        title = ?,
        author_or_creator = ?,
        publisher = ?,
        publish_year = ?,
        call_number = ?,
        ddc_code = ?,
        subject_or_region = ?,
        physical_desc = ?,
        rda_content_type = ?,
        rda_media_type = ?,
        rda_carrier_type = ?,
        file_path = ?,
        file_size_bytes = ?,
        external_url = ?,
        extra_metadata = ?,
        notes = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `);

    const result = stmt.run(
      data.collection_type,
      data.title,
      data.author_or_creator,
      data.publisher,
      data.publish_year,
      data.call_number,
      data.ddc_code,
      data.subject_or_region,
      data.physical_desc,
      data.rda_content_type,
      data.rda_media_type,
      data.rda_carrier_type,
      data.file_path,
      data.file_size_bytes,
      data.external_url,
      data.extra_metadata,
      data.notes,
      id
    );

    if (result.changes === 0) {
      return null;
    }

    return getCollectionById(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to update collection #${id}: ${message}`);
  }
}

/**
 * Deletes a collection record by ID. Returns true if a row was deleted.
 */
export function deleteCollection(id: number): boolean {
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM collections WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to delete collection #${id}: ${message}`);
  }
}
