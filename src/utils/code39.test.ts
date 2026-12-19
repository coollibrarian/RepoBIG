import { describe, expect, it } from 'vitest';
import { encodeCode39, sanitizeCode39 } from './code39';

describe('code39', () => {
  it('sanitizes lowercase and strips unsupported characters', () => {
    const result = sanitizeCode39('b00001@#!');
    expect(result.value).toBe('B00001');
    expect(result.hadInvalid).toBe(true);
  });

  it('encodes valid Code-39 bar geometry with start/stop delimiters', () => {
    const encoded = encodeCode39('BIG-001');
    expect(encoded.normalizedValue).toBe('BIG-001');
    expect(encoded.hasInvalidChars).toBe(false);
    // 9 chars (including * and *) * 5 bars per char = 45 bars
    expect(encoded.bars).toHaveLength(45);
    expect(encoded.totalWidth).toBeGreaterThan(0);
    const lastBar = encoded.bars[encoded.bars.length - 1];
    expect(lastBar.x + lastBar.width).toBeCloseTo(encoded.totalWidth, 5);
  });

  it('falls back gracefully when input becomes empty', () => {
    const encoded = encodeCode39('***');
    expect(encoded.normalizedValue).toBe('00001');
    expect(encoded.bars.length).toBeGreaterThan(0);
  });
});
