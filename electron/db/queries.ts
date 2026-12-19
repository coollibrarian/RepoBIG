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
  is_hidden?: number;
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
  page?: number;
  pageSize?: number;
  includeHidden?: boolean;
}

export interface PaginatedCollectionsResult {
  items: CollectionRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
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
 * Converts free-text user input into a safe SQLite FTS5 prefix MATCH expression.
 * Returns null if no searchable alphanumeric tokens are present.
 */
function buildFtsMatchQuery(rawSearch: string): string | null {
  const tokens = rawSearch
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z0-9]/g, ''))
    .filter((t) => t.length > 0);

  if (tokens.length === 0) {
    return null;
  }
  return tokens.map((token) => `"${token}"*`).join(' AND ');
}

function hasFtsTable(): boolean {
  try {
    const db = getDatabase();
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'collections_fts'")
      .get() as { name: string } | undefined;
    return Boolean(row?.name);
  } catch {
    return false;
  }
}

function buildCollectionWhereClause(filter: CollectionFilterParams): {
  whereClause: string;
  params: Array<string | number>;
} {
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (!filter.includeHidden) {
    clauses.push('COALESCE(c.is_hidden, 0) = 0');
  }

  if (filter.collectionType && filter.collectionType !== 'ALL') {
    clauses.push('c.collection_type = ?');
    params.push(filter.collectionType);
  }

  if (typeof filter.publishYear === 'number' && !Number.isNaN(filter.publishYear)) {
    clauses.push('c.publish_year = ?');
    params.push(filter.publishYear);
  }

  if (filter.scale && filter.scale.trim().length > 0) {
    clauses.push("c.extra_metadata LIKE ? ESCAPE '\\'");
    const escapedScale = filter.scale.trim().replace(/[%_\\]/g, '\\$&');
    params.push(`%${escapedScale}%`);
  }

  if (filter.search && filter.search.trim().length > 0) {
    const raw = filter.search.trim();
    const ftsQuery = hasFtsTable() ? buildFtsMatchQuery(raw) : null;
    if (ftsQuery) {
      clauses.push('c.id IN (SELECT rowid FROM collections_fts WHERE collections_fts MATCH ?)');
      params.push(ftsQuery);
    } else {
      const escaped = raw.replace(/[%_\\]/g, '\\$&');
      const likeTerm = `%${escaped}%`;
      clauses.push(
        "(c.title LIKE ? ESCAPE '\\' OR COALESCE(c.author_or_creator, '') LIKE ? ESCAPE '\\' OR COALESCE(c.publisher, '') LIKE ? ESCAPE '\\' OR COALESCE(c.subject_or_region, '') LIKE ? ESCAPE '\\' OR COALESCE(c.call_number, '') LIKE ? ESCAPE '\\' OR COALESCE(c.ddc_code, '') LIKE ? ESCAPE '\\' OR c.extra_metadata LIKE ? ESCAPE '\\')"
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return { whereClause, params };
}

/**
 * Lists collections matching optional search and filter criteria, ordered by latest update.
 * Uses FTS5 full-text search when available for sub-50ms performance at 100,000+ rows.
 */
export function listCollections(filter: CollectionFilterParams = {}): CollectionRecord[] {
  try {
    const db = getDatabase();
    const { whereClause, params } = buildCollectionWhereClause(filter);
    const hasPagination = typeof filter.pageSize === 'number' && filter.pageSize > 0;
    const limitClause = hasPagination ? 'LIMIT ? OFFSET ?' : '';
    const queryParams = hasPagination
      ? [
          ...params,
          Math.max(1, Math.min(500, Math.floor(filter.pageSize as number))),
          Math.max(0, ((Math.max(1, Math.floor(filter.page ?? 1)) - 1) * Math.max(1, Math.min(500, Math.floor(filter.pageSize as number))))),
        ]
      : params;

    const stmt = db.prepare(`
      SELECT c.*
      FROM collections c
      ${whereClause}
      ORDER BY c.updated_at DESC, c.id DESC
      ${limitClause}
    `);

    return stmt.all(...queryParams) as CollectionRecord[];
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to list collections: ${message}`);
  }
}

/**
 * Lists collections with server-side SQLite pagination (COUNT + LIMIT/OFFSET)
 * designed to stay responsive at 100,000+ records.
 */
export function listCollectionsPaged(
  filter: CollectionFilterParams = {}
): PaginatedCollectionsResult {
  try {
    const db = getDatabase();
    const { whereClause, params } = buildCollectionWhereClause(filter);
    const pageSize = Math.max(1, Math.min(200, Math.floor(filter.pageSize ?? 25)));
    const requestedPage = Math.max(1, Math.floor(filter.page ?? 1));

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM collections c ${whereClause}`)
      .get(...params) as { total: number };
    const totalCount = Number(countRow.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const page = Math.min(requestedPage, totalPages);
    const offset = (page - 1) * pageSize;

    const items = db
      .prepare(`
        SELECT c.*
        FROM collections c
        ${whereClause}
        ORDER BY c.updated_at DESC, c.id DESC
        LIMIT ? OFFSET ?
      `)
      .all(...params, pageSize, offset) as CollectionRecord[];

    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to list paginated collections: ${message}`);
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

/**
 * Sets or clears the visibility flag (is_hidden) of a collection record.
 * Hidden collections remain visible to Admin/Super Admin for metadata fixes
 * but are excluded from User / Read-Only catalog views.
 */
export function setCollectionHidden(id: number, isHidden: boolean): CollectionRecord | null {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE collections
      SET is_hidden = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `);
    const result = stmt.run(isHidden ? 1 : 0, id);
    if (result.changes === 0) {
      return null;
    }
    return getCollectionById(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to update visibility for collection #${id}: ${message}`);
  }
}
