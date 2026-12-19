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

const commonAdminExtraShape = {
  bahasa: optionalText,
  tanggal_inventaris: optionalText,
  nomor_induk: optionalText,
  sumber_perolehan: optionalText,
};

export const petaExtraSchema = z.object({
  ...commonAdminExtraShape,
  skala: z.string().trim().min(1, 'Skala peta wajib diisi (contoh: 1:25.000).'),
  nlp: z.string().trim().min(1, 'Nomor Lembar Peta (NLP) wajib diisi (contoh: 1209-143).'),
  proyeksi: optionalText,
  datum: optionalText,
  koordinat: optionalText,
  tahun_survei: optionalText,
  bentuk_peta: optionalText,
  jenis_peta: optionalText,
  edisi_peta: optionalText,
  sistem_koordinat: optionalText,
  kode_epsg: optionalText,
  wilayah_cakupan: optionalText,
  ukuran_lembar: optionalText,
  nomor_rak_laci: optionalText,
  format_file_digital: optionalText,
  resolusi_dpi: optionalText,
  lisensi_distribusi: optionalText,
});

export const seriBigExtraSchema = z.object({
  ...commonAdminExtraShape,
  nama_seri: z.string().trim().min(1, 'Nama seri terbitan BIG wajib diisi.'),
  volume_edisi: optionalText,
  issn: optionalText,
  unit_penerbit: optionalText,
  isbn: optionalText,
  jenis_terbitan: optionalText,
  editor_atau_tim_penyusun: optionalText,
  nomor_seri_atau_laporan: optionalText,
  frekuensi_terbit: optionalText,
  status_ketersediaan: optionalText,
  lokasi_rak: optionalText,
  jumlah_eksemplar: optionalText,
  status_akses: optionalText,
  doi_atau_url_resmi: optionalText,
  abstrak_atau_ringkasan: optionalText,
});

export const karyaStafExtraSchema = z.object({
  ...commonAdminExtraShape,
  jenjang: z.enum(['S1', 'S2', 'S3'], {
    message: 'Pilih jenjang pendidikan (S1, S2, atau S3).',
  }),
  universitas: z.string().trim().min(1, 'Nama universitas wajib diisi.'),
  unit_kerja_staf: optionalText,
  nip_penulis: optionalText,
  program_studi: optionalText,
  fakultas: optionalText,
  jenis_karya: optionalText,
  pembimbing: optionalText,
  abstrak: optionalText,
  kata_kunci: optionalText,
  doi_atau_url_kampus: optionalText,
  status_akses_karya: optionalText,
  tanggal_akhir_embargo: optionalText,
});

export const ebookOaExtraSchema = z.object({
  ...commonAdminExtraShape,
  status_akses: z.string().trim().min(1, 'Status akses wajib diisi.'),
  mode_simpan: z.enum(['lokal', 'link_only']),
  isbn_atau_eisbn: optionalText,
  doi: optionalText,
  lisensi_oa: optionalText,
  platform_sumber: optionalText,
  format_file: optionalText,
  edisi: optionalText,
  jumlah_halaman: optionalText,
  tanggal_akses_terakhir: optionalText,
  sinopsis: optionalText,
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

  const commonAdminDefaults = {
    bahasa: 'Indonesia',
    tanggal_inventaris: '',
    nomor_induk: '',
    sumber_perolehan: '',
  };

  switch (collectionType) {
    case 'PETA':
      return {
        ...shared,
        ...PETA_RDA_DEFAULTS,
        collection_type: 'PETA',
        ddc_code: '912',
        extra_metadata: {
          ...commonAdminDefaults,
          skala: '',
          nlp: '',
          proyeksi: '',
          datum: 'SRGI 2013 / WGS 84',
          koordinat: '',
          tahun_survei: '',
          bentuk_peta: '',
          jenis_peta: '',
          edisi_peta: '',
          sistem_koordinat: '',
          kode_epsg: '',
          wilayah_cakupan: '',
          ukuran_lembar: '',
          nomor_rak_laci: '',
          format_file_digital: '',
          resolusi_dpi: '',
          lisensi_distribusi: '',
        },
      };
    case 'SERI_BIG':
      return {
        ...shared,
        collection_type: 'SERI_BIG',
        publisher: 'Badan Informasi Geospasial',
        extra_metadata: {
          ...commonAdminDefaults,
          nama_seri: '',
          volume_edisi: '',
          issn: '',
          unit_penerbit: 'PKIG',
          isbn: '',
          jenis_terbitan: '',
          editor_atau_tim_penyusun: '',
          nomor_seri_atau_laporan: '',
          frekuensi_terbit: '',
          status_ketersediaan: '',
          lokasi_rak: '',
          jumlah_eksemplar: '',
          status_akses: 'Umum/Terbuka',
          doi_atau_url_resmi: '',
          abstrak_atau_ringkasan: '',
        },
      };
    case 'KARYA_STAF':
      return {
        ...shared,
        collection_type: 'KARYA_STAF',
        extra_metadata: {
          ...commonAdminDefaults,
          jenjang: 'S2',
          universitas: '',
          unit_kerja_staf: 'PKIG',
          nip_penulis: '',
          program_studi: '',
          fakultas: '',
          jenis_karya: '',
          pembimbing: '',
          abstrak: '',
          kata_kunci: '',
          doi_atau_url_kampus: '',
          status_akses_karya: 'Terbuka',
          tanggal_akhir_embargo: '',
        },
      };
    case 'EBOOK_OA':
      return {
        ...shared,
        collection_type: 'EBOOK_OA',
        extra_metadata: {
          ...commonAdminDefaults,
          status_akses: 'Open Access',
          mode_simpan: 'link_only',
          isbn_atau_eisbn: '',
          doi: '',
          lisensi_oa: '',
          platform_sumber: '',
          format_file: 'PDF',
          edisi: '',
          jumlah_halaman: '',
          tanggal_akses_terakhir: '',
          sinopsis: '',
        },
      };
  }
}
