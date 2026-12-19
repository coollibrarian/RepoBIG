import type { CollectionRecord } from '@/types/collection';

/**
 * Safely parses extra_metadata JSON from a CollectionRecord.
 */
export function parseExtraMetadata(record: CollectionRecord): Record<string, string> {
  try {
    const parsed = JSON.parse(record.extra_metadata || '{}') as Record<string, unknown>;
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      result[key] = typeof value === 'string' ? value : String(value ?? '');
    }
    return result;
  } catch {
    return {};
  }
}
