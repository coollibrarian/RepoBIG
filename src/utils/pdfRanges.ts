/**
 * Parses a human-friendly 1-based page range string such as "1-3, 5, 8-10"
 * into sorted, unique 1-based page numbers bounded by totalPages.
 */
export function parsePageRange(input: string, totalPages: number): {
  pages: number[];
  error: string | null;
} {
  if (totalPages <= 0) {
    return { pages: [], error: 'Dokumen tidak memiliki halaman.' };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      pages: Array.from({ length: totalPages }, (_, idx) => idx + 1),
      error: null,
    };
  }

  const parts = trimmed.split(',').map((part) => part.trim()).filter(Boolean);
  const selected = new Set<number>();

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < 1 || start > end || start > totalPages) {
        return {
          pages: [],
          error: `Rentang tidak valid: "${part}" (maksimal ${totalPages} halaman).`,
        };
      }
      const clampedEnd = Math.min(end, totalPages);
      for (let p = start; p <= clampedEnd; p += 1) {
        selected.add(p);
      }
      continue;
    }

    const singleMatch = part.match(/^(\d+)$/);
    if (singleMatch) {
      const page = Number(singleMatch[1]);
      if (page < 1 || page > totalPages) {
        return {
          pages: [],
          error: `Nomor halaman ${page} di luar batas (1–${totalPages}).`,
        };
      }
      selected.add(page);
      continue;
    }

    return {
      pages: [],
      error: `Format tidak dikenali: "${part}". Gunakan contoh: 1-3, 5, 8-10.`,
    };
  }

  const pages = Array.from(selected).sort((a, b) => a - b);
  return { pages, error: null };
}

/**
 * Splits total pages into consecutive chunks of size `chunkSize`.
 */
export function buildPageChunks(totalPages: number, chunkSize: number): number[][] {
  if (totalPages <= 0) {
    return [];
  }
  const safeChunk = Math.max(1, Math.floor(chunkSize));
  const chunks: number[][] = [];
  for (let start = 1; start <= totalPages; start += safeChunk) {
    const chunk: number[] = [];
    const end = Math.min(totalPages, start + safeChunk - 1);
    for (let p = start; p <= end; p += 1) {
      chunk.push(p);
    }
    chunks.push(chunk);
  }
  return chunks;
}
