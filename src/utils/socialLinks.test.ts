import { describe, expect, it } from 'vitest';
import { normalizeSocialUrl } from './socialLinks';

describe('socialLinks', () => {
  it('normalizes handles and safe URLs while rejecting dangerous protocols', () => {
    expect(normalizeSocialUrl('instagram', '@pkig_big')).toBe(
      'https://www.instagram.com/pkig_big'
    );
    expect(normalizeSocialUrl('linkedin', 'https://linkedin.com/in/budi')).toBe(
      'https://linkedin.com/in/budi'
    );
    expect(normalizeSocialUrl('website', 'big.go.id')).toBe('https://big.go.id/');
    expect(normalizeSocialUrl('website', 'javascript:alert(1)')).toBeNull();
    expect(normalizeSocialUrl('facebook', '   ')).toBeNull();
  });
});
