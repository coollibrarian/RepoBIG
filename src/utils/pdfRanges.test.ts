import { describe, expect, it } from 'vitest';
import { buildPageChunks, parsePageRange } from './pdfRanges';

describe('pdfRanges', () => {
  it('parses mixed ranges and single pages sorted uniquely', () => {
    const res = parsePageRange('5, 1-3, 2, 8-10', 10);
    expect(res.error).toBeNull();
    expect(res.pages).toEqual([1, 2, 3, 5, 8, 9, 10]);
  });

  it('returns all pages when input is blank', () => {
    const res = parsePageRange('   ', 4);
    expect(res.error).toBeNull();
    expect(res.pages).toEqual([1, 2, 3, 4]);
  });

  it('rejects invalid ranges and out-of-bounds numbers', () => {
    expect(parsePageRange('7-3', 10).error).toBeTruthy();
    expect(parsePageRange('15', 10).error).toBeTruthy();
    expect(parsePageRange('abc', 10).error).toBeTruthy();
  });

  it('builds balanced fixed-size chunks', () => {
    expect(buildPageChunks(7, 3)).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7],
    ]);
  });
});
