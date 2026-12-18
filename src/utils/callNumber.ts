import type { CollectionType } from '@/types/ipc';

export interface CallNumberInput {
  collectionType: CollectionType;
  ddcCode?: string | null;
  authorOrCreator?: string | null;
  subjectOrRegion?: string | null;
  title: string;
}

const DEFAULT_DDC_BY_PILLAR: Record<CollectionType, string> = {
  PETA: '912',
  SERI_BIG: '526',
  KARYA_STAF: '526',
  EBOOK_OA: '526',
};

const LEADING_ARTICLES = new Set(['a', 'an', 'the']);

/**
 * Extracts the first 3 uppercase alphanumeric letters of the heading/author/region.
 */
function extractThreeLetterCode(sourceText: string | null | undefined): string {
  const cleaned = (sourceText ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, '');

  if (cleaned.length === 0) {
    return 'BIG';
  }

  return cleaned.slice(0, 3).toUpperCase();
}

/**
 * Extracts the first significant lowercase letter of the title, skipping leading
 * English articles ('a', 'an', 'the').
 */
function extractTitleInitial(title: string): string {
  const tokens = title
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''))
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return 'x';
  }

  const firstTokenLower = tokens[0].toLowerCase();
  const targetToken =
    LEADING_ARTICLES.has(firstTokenLower) && tokens.length > 1 ? tokens[1] : tokens[0];

  return targetToken.charAt(0).toLowerCase();
}

/**
 * Builds an institutional DDC call number (e.g., "912 CIB p").
 * For PETA, prioritizes subjectOrRegion as the 3-letter heading; for other pillars,
 * prioritizes authorOrCreator with fallback to subjectOrRegion.
 */
export function buildCallNumber(input: CallNumberInput): string {
  const ddc = (input.ddcCode ?? '').trim() || DEFAULT_DDC_BY_PILLAR[input.collectionType];

  const headingSource =
    input.collectionType === 'PETA'
      ? input.subjectOrRegion?.trim() || input.authorOrCreator?.trim()
      : input.authorOrCreator?.trim() || input.subjectOrRegion?.trim();

  const threeLetter = extractThreeLetterCode(headingSource);
  const titleInitial = extractTitleInitial(input.title);

  return `${ddc} ${threeLetter} ${titleInitial}`;
}
