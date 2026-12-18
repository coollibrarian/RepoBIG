import { describe, expect, it } from 'vitest';
import { buildCallNumber } from './callNumber';

describe('buildCallNumber', () => {
  it('builds a PETA call number using DDC, 3-letter region, and 1-letter title', () => {
    const result = buildCallNumber({
      collectionType: 'PETA',
      ddcCode: '912',
      subjectOrRegion: 'Cibinong, Bogor',
      authorOrCreator: 'Badan Informasi Geospasial',
      title: 'Peta Rupabumi Indonesia Lembar Cibinong',
    });

    expect(result).toBe('912 CIB p');
  });

  it('skips leading English articles (a, an, the) when extracting title initial', () => {
    expect(
      buildCallNumber({
        collectionType: 'EBOOK_OA',
        ddcCode: '526',
        authorOrCreator: 'Sutrisno',
        title: 'The Atlas of Indonesian Archipelago',
      })
    ).toBe('526 SUT a');

    expect(
      buildCallNumber({
        collectionType: 'EBOOK_OA',
        ddcCode: '526',
        authorOrCreator: 'Sutrisno',
        title: 'A Guide to Geodesy',
      })
    ).toBe('526 SUT g');

    expect(
      buildCallNumber({
        collectionType: 'EBOOK_OA',
        ddcCode: '526',
        authorOrCreator: 'Sutrisno',
        title: 'An Introduction to Cartography',
      })
    ).toBe('526 SUT i');
  });

  it('falls back to default DDC and BIG heading when fields are empty', () => {
    const result = buildCallNumber({
      collectionType: 'PETA',
      ddcCode: '',
      subjectOrRegion: '',
      authorOrCreator: '',
      title: 'Topografi Jawa Barat',
    });

    expect(result).toBe('912 BIG t');
  });
});
