import { z } from 'zod';

const optionalText = z.string().trim().optional().or(z.literal(''));

const baseCollectionSchema = z.object({
  title: z.string().trim().min(1, 'Judul koleksi wajib diisi.'),
  author_or_creator: optionalText,
  publisher: optionalText,
  publish_year: z
    .number({ message: 'Tahun terbit harus berupa angka.' })
    .int('Tahun terbit harus bilangan bulat.')
    .min(1900, 'Tahun minimal 1900')
    .max(2100, 'Tahun maksimal 2100')
    .nullable(),
  call_number: optionalText,
  ddc_code: optionalText,
  subject_or_region: optionalText,
  physical_desc: optionalText,
  rda_content_type: optionalText,
  rda_media_type: optionalText,
  rda_carrier_type: optionalText,
  external_url: optionalText,
  notes: optionalText,
});

export const petaExtraSchema = z.object({
  skala: z.string().trim().min(1, 'Skala peta wajib diisi (contoh: 1:25.000).'),
  nlp: z.string().trim().min(1, 'Nomor Lembar Peta (NLP) wajib diisi (contoh: 1209-143).'),
  proyeksi: optionalText,
  datum: optionalText,
  koordinat: optionalText,
  tahun_survei: optionalText,
});

export const seriBigExtraSchema = z.object({
  nama_seri: z.string().trim().min(1, 'Nama seri terbitan BIG wajib diisi.'),
  volume_edisi: optionalText,
  issn: optionalText,
  unit_penerbit: optionalText,
});

export const karyaStafExtraSchema = z.object({
  jenjang: z.enum(['S1', 'S2', 'S3'], {
    message: 'Pilih jenjang pendidikan (S1, S2, atau S3).',
  }),
  universitas: z.string().trim().min(1, 'Nama universitas wajib diisi.'),
  unit_kerja_staf: optionalText,
});

export const ebookOaExtraSchema = z.object({
  status_akses: z.string().trim().min(1, 'Status akses wajib diisi.'),
  mode_simpan: z.enum(['lokal', 'link_only']),
});

export const petaCollectionSchema = baseCollectionSchema.extend({
  collection_type: z.literal('PETA'),
  extra_metadata: petaExtraSchema,
});

export const seriBigCollectionSchema = baseCollectionSchema.extend({
  collection_type: z.literal('SERI_BIG'),
  extra_metadata: seriBigExtraSchema,
});

export const karyaStafCollectionSchema = baseCollectionSchema.extend({
  collection_type: z.literal('KARYA_STAF'),
  extra_metadata: karyaStafExtraSchema,
});

export const ebookOaCollectionSchema = baseCollectionSchema
  .extend({
    collection_type: z.literal('EBOOK_OA'),
    extra_metadata: ebookOaExtraSchema,
  })
  .superRefine((data, ctx) => {
    if (data.extra_metadata.mode_simpan === 'link_only') {
      const url = data.external_url?.trim() ?? '';
      if (!url) {
        ctx.addIssue({
          code: 'custom',
          path: ['external_url'],
          message: 'Tautan URL sumber wajib diisi pada mode Link-Only.',
        });
        return;
      }
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          ctx.addIssue({
            code: 'custom',
            path: ['external_url'],
            message: 'URL harus diawali dengan http:// atau https://.',
          });
        }
      } catch {
        ctx.addIssue({
          code: 'custom',
          path: ['external_url'],
          message: 'Format URL tidak valid (contoh: https://geoportal.big.go.id/...).',
        });
      }
    }
  });

export const collectionFormSchema = z.discriminatedUnion('collection_type', [
  petaCollectionSchema,
  seriBigCollectionSchema,
  karyaStafCollectionSchema,
  ebookOaCollectionSchema,
]);

export type CollectionFormValues = z.infer<typeof collectionFormSchema>;

export const PETA_RDA_DEFAULTS = {
  rda_content_type: 'cartographic image',
  rda_media_type: 'unmediated',
  rda_carrier_type: 'sheet',
} as const;

/**
 * Returns default form values for a given collection pillar.
 */
export function getDefaultValuesForType(
  collectionType: CollectionFormValues['collection_type']
): CollectionFormValues {
  const shared = {
    title: '',
    author_or_creator: '',
    publisher: '',
    publish_year: null,
    call_number: '',
    ddc_code: '',
    subject_or_region: '',
    physical_desc: '',
    rda_content_type: '',
    rda_media_type: '',
    rda_carrier_type: '',
    external_url: '',
    notes: '',
  };

  switch (collectionType) {
    case 'PETA':
      return {
        ...shared,
        ...PETA_RDA_DEFAULTS,
        collection_type: 'PETA',
        ddc_code: '912',
        extra_metadata: {
          skala: '',
          nlp: '',
          proyeksi: '',
          datum: 'SRGI 2013 / WGS 84',
          koordinat: '',
          tahun_survei: '',
        },
      };
    case 'SERI_BIG':
      return {
        ...shared,
        collection_type: 'SERI_BIG',
        publisher: 'Badan Informasi Geospasial',
        extra_metadata: {
          nama_seri: '',
          volume_edisi: '',
          issn: '',
          unit_penerbit: 'PKIG',
        },
      };
    case 'KARYA_STAF':
      return {
        ...shared,
        collection_type: 'KARYA_STAF',
        extra_metadata: {
          jenjang: 'S2',
          universitas: '',
          unit_kerja_staf: 'PKIG',
        },
      };
    case 'EBOOK_OA':
      return {
        ...shared,
        collection_type: 'EBOOK_OA',
        extra_metadata: {
          status_akses: 'Open Access',
          mode_simpan: 'link_only',
        },
      };
  }
}
