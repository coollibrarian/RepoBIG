import type * as pdfjsLib from 'pdfjs-dist';

export type TocSource = 'outline' | 'extracted_toc' | 'none';

export interface TocEntry {
  title: string;
  pageNumber: number | null;
  printedPage?: string;
  depth: number;
}

export interface ExtractedTocResult {
  source: TocSource;
  entries: TocEntry[];
}

interface TextLineItem {
  x: number;
  str: string;
}

const TOC_HEADER_REGEX = /\b(daftar\s+isi|table\s+of\s+contents)\b/i;
const TRAILING_PAGE_REGEX = /^(.*?)(?:\.{2,}|\s{2,}|\s)(\d{1,4}|[ivxlcdm]{1,6})\s*$/i;
const AUTHOR_LINE_REGEX = /^oleh\s*:\s*/i;
const SECTION_HEADER_REGEX = /^(bagian|bab|chapter|part)\s+([0-9]+|[ivxlcdm]+)\b\.?:?\s*(.*)$/i;
const NOISE_LINE_REGEX = /^(daftar\s+isi|table\s+of\s+contents|khazanahgeoheritage|\d+|[ivxlcdm]+)$/i;

/**
 * Extracts real Y-ordered text lines from a PDF page.
 */
async function getPageLines(doc: pdfjsLib.PDFDocumentProxy, pageNum: number): Promise<string[]> {
  const page = await doc.getPage(pageNum);
  const tc = await page.getTextContent();
  const linesMap = new Map<number, TextLineItem[]>();

  for (const rawItem of tc.items) {
    if (!('str' in rawItem) || !rawItem.str.trim()) {
      continue;
    }
    const y = Math.round(rawItem.transform[5] / 4) * 4;
    let bucket = linesMap.get(y);
    if (!bucket) {
      bucket = [];
      linesMap.set(y, bucket);
    }
    bucket.push({ x: rawItem.transform[4], str: rawItem.str });
  }

  const sortedYs = Array.from(linesMap.keys()).sort((a, b) => b - a);
  return sortedYs
    .map((y) => {
      const items = linesMap.get(y) ?? [];
      return items
        .sort((a, b) => a.x - b.x)
        .map((item) => item.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    })
    .filter((line) => line.length > 0);
}

/**
 * Converts a PDF embedded outline tree into flat clickable TocEntry items.
 */
async function resolveOutlineEntries(
  doc: pdfjsLib.PDFDocumentProxy,
  items: unknown[],
  depth = 0
): Promise<TocEntry[]> {
  const entries: TocEntry[] = [];
  for (const rawItem of items) {
    const item = rawItem as {
      title?: string;
      dest?: string | unknown[] | null;
      items?: unknown[];
    };
    let pageNumber: number | null = null;
    try {
      let dest = item.dest ?? null;
      if (typeof dest === 'string') {
        dest = await doc.getDestination(dest);
      }
      if (Array.isArray(dest) && dest[0]) {
        const index = await doc.getPageIndex(dest[0] as Parameters<typeof doc.getPageIndex>[0]);
        pageNumber = index + 1;
      }
    } catch {
      pageNumber = null;
    }

    if (item.title && item.title.trim().length > 0) {
      entries.push({
        title: item.title.trim(),
        pageNumber,
        printedPage: pageNumber ? String(pageNumber) : undefined,
        depth,
      });
    }
    if (Array.isArray(item.items) && item.items.length > 0 && depth < 3) {
      const children = await resolveOutlineEntries(doc, item.items, depth + 1);
      entries.push(...children);
    }
  }
  return entries;
}

/**
 * Parses a single printed TOC line into title + optional trailing page token.
 */
function parseTocLine(line: string): { title: string; pageToken: string | null } {
  const cleaned = line.replace(/\s+/g, ' ').trim();
  const match = TRAILING_PAGE_REGEX.exec(cleaned);
  if (!match) {
    return { title: cleaned, pageToken: null };
  }
  const title = match[1].replace(/[.\s]+$/, '').trim();
  const pageToken = match[2].trim();
  if (!title || title.length < 2) {
    return { title: cleaned, pageToken: null };
  }
  return { title, pageToken };
}

/**
 * Attempts to detect the printed-page-to-PDF-page offset using the TOC page itself
 * or the first Arabic-numbered body page after front matter.
 */
function computeBodyPageOffset(
  docNumPages: number,
  tocPages: number[],
  parsedEntries: Array<{ title: string; numericPage: number | null }>
): number {
  if (tocPages.length === 0) {
    return 0;
  }

  // Case 1: Entry literally named "Daftar Isi" with an Arabic printed page number (e.g., Geoheritage: Daftar Isi = 2 on PDF page 3)
  const daftarIsiEntry = parsedEntries.find(
    (entry) => /^daftar\s+isi$/i.test(entry.title) && entry.numericPage !== null
  );
  if (daftarIsiEntry && daftarIsiEntry.numericPage !== null) {
    const candidate = tocPages[0] - daftarIsiEntry.numericPage;
    if (candidate >= 0 && candidate < Math.min(40, docNumPages)) {
      return candidate;
    }
  }

  // Case 2: Offset is the last TOC page (common when front matter uses Roman numerals i..xii and body starts at page 1)
  return Math.max(0, Math.min(tocPages[tocPages.length - 1], docNumPages - 1));
}

/**
 * Extracts a structured Table of Contents from a PDF document:
 * 1) Uses embedded PDF outline bookmarks when available.
 * 2) Otherwise scans pages 1–20 for printed "Daftar Isi" / "Table of Contents" pages.
 */
export async function extractPdfToc(doc: pdfjsLib.PDFDocumentProxy): Promise<ExtractedTocResult> {
  // 1. Try embedded PDF outline first
  try {
    const outline = await doc.getOutline();
    if (outline && outline.length > 0) {
      const entries = await resolveOutlineEntries(doc, outline);
      if (entries.length > 0) {
        return { source: 'outline', entries };
      }
    }
  } catch {
    // Fall through to text extraction
  }

  // 2. Scan front matter pages for printed "Daftar Isi"
  const scanLimit = Math.min(doc.numPages, 22);
  let tocStartPage: number | null = null;
  let tocStartLines: string[] = [];

  for (let p = 1; p <= scanLimit; p += 1) {
    try {
      const lines = await getPageLines(doc, p);
      const joined = lines.join(' ');
      if (TOC_HEADER_REGEX.test(joined)) {
        const entryLikeCount = lines.filter((line) => parseTocLine(line).pageToken !== null).length;
        if (entryLikeCount >= 3 || p <= 12) {
          tocStartPage = p;
          tocStartLines = lines;
          break;
        }
      }
    } catch {
      // Skip unreadable page
    }
  }

  if (tocStartPage === null) {
    return { source: 'none', entries: [] };
  }

  // Gather continuation TOC pages (some books spread Daftar Isi over 2–6 pages)
  const tocPages: number[] = [tocStartPage];
  const allRawLines: string[] = [...tocStartLines];

  for (let nextP = tocStartPage + 1; nextP <= Math.min(doc.numPages, tocStartPage + 5); nextP += 1) {
    try {
      const lines = await getPageLines(doc, nextP);
      const entryLikeCount = lines.filter((line) => parseTocLine(line).pageToken !== null).length;
      if (entryLikeCount >= 3) {
        tocPages.push(nextP);
        allRawLines.push(...lines);
      } else {
        break;
      }
    } catch {
      break;
    }
  }

  // Reconstruct structured TOC entries (merging multi-line titles & "Oleh:" lines)
  const rawEntries: Array<{
    title: string;
    printedPage: string | undefined;
    numericPage: number | null;
    depth: number;
  }> = [];

  let pendingPrefix = '';
  let pendingSectionPrefix = '';

  for (const rawLine of allRawLines) {
    if (NOISE_LINE_REGEX.test(rawLine)) {
      continue;
    }

    const sectionMatch = SECTION_HEADER_REGEX.exec(rawLine);
    if (sectionMatch && parseTocLine(rawLine).pageToken === null) {
      pendingSectionPrefix = `${sectionMatch[1].toUpperCase()} ${sectionMatch[2].toUpperCase()}`;
      if (sectionMatch[3]) {
        pendingSectionPrefix += `: ${sectionMatch[3].trim()}`;
      }
      pendingPrefix = '';
      continue;
    }

    const { title, pageToken } = parseTocLine(rawLine);

    if (pageToken !== null) {
      const isNumeric = /^\d+$/.test(pageToken);
      const numericPage = isNumeric ? Number(pageToken) : null;

      let finalTitle = title;
      let depth = 0;

      if (AUTHOR_LINE_REGEX.test(title) && pendingPrefix) {
        finalTitle = pendingPrefix;
        pendingPrefix = '';
        depth = 1;
      } else if (pendingSectionPrefix) {
        finalTitle = `${pendingSectionPrefix} — ${title}`;
        pendingSectionPrefix = '';
        depth = 0;
      } else if (pendingPrefix) {
        finalTitle = `${pendingPrefix} ${title}`;
        pendingPrefix = '';
        depth = /^[a-z0-9-]+[.)]?\s/i.test(finalTitle) ? 1 : 0;
      } else if (/^[-•]\s+/.test(finalTitle)) {
        finalTitle = finalTitle.replace(/^[-•]\s+/, '');
        depth = 1;
      } else if (/^[a-z]\.\s+/i.test(finalTitle)) {
        depth = 1;
      }

      if (finalTitle.length >= 2 && finalTitle.length <= 160) {
        rawEntries.push({
          title: finalTitle,
          printedPage: pageToken,
          numericPage,
          depth,
        });
      }
    } else if (title.length >= 3 && title.length <= 120) {
      // Likely first line of a wrapped entry or a subsection label
      if (/^[a-z]\.\s+/i.test(title) || /^[-•]\s+/.test(title)) {
        pendingPrefix = title.replace(/^[-•]\s+/, '');
      } else if (!AUTHOR_LINE_REGEX.test(title)) {
        pendingPrefix = pendingPrefix ? `${pendingPrefix} ${title}` : title;
      }
    }
  }

  if (rawEntries.length === 0) {
    return { source: 'none', entries: [] };
  }

  const offset = computeBodyPageOffset(doc.numPages, tocPages, rawEntries);

  const entries: TocEntry[] = rawEntries
    .map((entry) => {
      let mappedPage: number | null = null;
      if (entry.numericPage !== null) {
        const candidate = entry.numericPage + offset;
        if (candidate >= 1 && candidate <= doc.numPages) {
          mappedPage = candidate;
        }
      }
      return {
        title: entry.title,
        pageNumber: mappedPage,
        printedPage: entry.printedPage,
        depth: entry.depth,
      };
    })
    .filter((entry) => entry.pageNumber !== null);

  return entries.length > 0 ? { source: 'extracted_toc', entries } : { source: 'none', entries: [] };
}
