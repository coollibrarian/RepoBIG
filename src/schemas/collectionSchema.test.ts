import { describe, expect, it } from 'vitest';
import { collectionFormSchema, getDefaultValuesForType } from './collectionSchema';

describe('collectionFormSchema', () => {
  it('rejects PETA input when title, skala, or nlp is missing', () => {
    const base = getDefaultValuesForType('PETA');
    const result = collectionFormSchema.safeParse({
      ...base,
      title: '',
      extra_metadata: {
        ...base.extra_metadata,
        skala: '',
        nlp: '',
      },
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'));
      expect(paths).toContain('title');
      expect(paths).toContain('extra_metadata.skala');
      expect(paths).toContain('extra_metadata.nlp');
    }
  });

  it('accepts valid PETA input', () => {
    const base = getDefaultValuesForType('PETA');
    const result = collectionFormSchema.safeParse({
      ...base,
      title: 'Peta RBI Lembar Cibinong',
      extra_metadata: {
        ...base.extra_metadata,
        skala: '1:25.000',
        nlp: '1209-143',
      },
    });

    expect(result.success).toBe(true);
  });

  it('accepts EBOOK_OA in link_only mode with a valid URL and rejects invalid URLs', () => {
    const base = getDefaultValuesForType('EBOOK_OA');

    const valid = collectionFormSchema.safeParse({
      ...base,
      title: 'Panduan Standar Geospasial BIG',
      external_url: 'https://tanahair.indonesia.go.id/panduan.pdf',
      extra_metadata: {
        status_akses: 'Open Access',
        mode_simpan: 'link_only',
      },
    });
    expect(valid.success).toBe(true);

    const invalid = collectionFormSchema.safeParse({
      ...base,
      title: 'Panduan Standar Geospasial BIG',
      external_url: 'bukan-url-valid',
      extra_metadata: {
        status_akses: 'Open Access',
        mode_simpan: 'link_only',
      },
    });
    expect(invalid.success).toBe(false);
  });
});
