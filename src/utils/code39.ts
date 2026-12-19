/**
 * Standard Code-39 barcode encoder (zero-dependency, offline-first).
 * Each character consists of 9 alternating bar/space elements (3 wide, 6 narrow).
 */

const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

export interface Code39Bar {
  x: number;
  width: number;
}

export interface Code39Encoding {
  normalizedValue: string;
  bars: Code39Bar[];
  totalWidth: number;
  hasInvalidChars: boolean;
}

const WIDE_RATIO = 2.5;
const NARROW_WIDTH = 1;
const GAP_WIDTH = 1;

/**
 * Strips characters unsupported by Code-39 (excluding the reserved start/stop `*`).
 */
export function sanitizeCode39(raw: string): { value: string; hadInvalid: boolean } {
  const upper = raw.toUpperCase();
  let result = '';
  let hadInvalid = false;

  for (const ch of upper) {
    if (ch !== '*' && CODE39_PATTERNS[ch]) {
      result += ch;
    } else if (ch !== '*') {
      hadInvalid = true;
    }
  }

  return { value: result, hadInvalid };
}

/**
 * Encodes text into normalized Code-39 vector bar positions.
 */
export function encodeCode39(raw: string): Code39Encoding {
  const { value, hadInvalid } = sanitizeCode39(raw.trim());
  const normalizedValue = value.length > 0 ? value : '00001';
  const fullText = `*${normalizedValue}*`;

  const bars: Code39Bar[] = [];
  let cursor = 0;

  for (let charIdx = 0; charIdx < fullText.length; charIdx += 1) {
    const pattern = CODE39_PATTERNS[fullText[charIdx]];
    if (!pattern) {
      continue;
    }

    for (let i = 0; i < pattern.length; i += 1) {
      const width = pattern[i] === 'w' ? WIDE_RATIO : NARROW_WIDTH;
      // Even indices are bars; odd indices are spaces
      if (i % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }

    if (charIdx < fullText.length - 1) {
      cursor += GAP_WIDTH;
    }
  }

  return {
    normalizedValue,
    bars,
    totalWidth: cursor,
    hasInvalidChars: hadInvalid,
  };
}
