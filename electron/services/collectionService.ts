import { z } from 'zod';
import {
  createCollection,
  deleteCollection,
  getCollectionById,
  listCollections,
  listCollectionsPaged,
  setCollectionHidden,
  updateCollection,
} from '../db/queries';
import { copyAttachmentToStorage, deleteStorageFile } from './storageService';
import type {
  CollectionFilterParams,
  CollectionRecord,
  CollectionWriteData,
  PaginatedCollectionsResult,
} from '../db/queries';
import type { IpcResponse } from './storageService';

const optionalNullableString = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

const basePayloadSchema = z.object({
  title: z.string().trim().min(1, 'Judul koleksi wajib diisi.'),
  author_or_creator: optionalNullableString,
  publisher: optionalNullableString,
  publish_year: z
    .number()
    .int()
    .min(1900, 'Tahun terbit minimal 1900.')
    .max(2100, 'Tahun terbit maksimal 2100.')
    .nullable()
    .optional()
    .transform((val) => (typeof val === 'number' && !Number.isNaN(val) ? val : null)),
  call_number: optionalNullableString,
  ddc_code: optionalNullableString,
  subject_or_region: optionalNullableString,
  physical_desc: optionalNullableString,
  rda_content_type: optionalNullableString,
  rda_media_type: optionalNullableString,
  rda_carrier_type: optionalNullableString,
  external_url: optionalNullableString,
  source_file_path: optionalNullableString,
  remove_attachment: z.boolean().optional().default(false),
  notes: optionalNullableString,
});

const optionalStringField = z.string().trim().optional().default('');

const commonAdminExtraShape = {
  bahasa: optionalStringField,
  tanggal_inventaris: optionalStringField,
  nomor_induk: optionalStringField,
  sumber_perolehan: optionalStringField,
};

const petaExtraSchema = z.object({
  ...commonAdminExtraShape,
  skala: z.string().trim().min(1, 'Skala peta wajib diisi.'),
  nlp: z.string().trim().min(1, 'Nomor Lembar Peta (NLP) wajib diisi.'),
  proyeksi: optionalStringField,
  datum: optionalStringField,
  koordinat: optionalStringField,
  tahun_survei: optionalStringField,
  bentuk_peta: optionalStringField,
  jenis_peta: optionalStringField,
  edisi_peta: optionalStringField,
  sistem_koordinat: optionalStringField,
  kode_epsg: optionalStringField,
  wilayah_cakupan: optionalStringField,
  ukuran_lembar: optionalStringField,
  nomor_rak_laci: optionalStringField,
  format_file_digital: optionalStringField,
  resolusi_dpi: optionalStringField,
  lisensi_distribusi: optionalStringField,
});

const seriBigExtraSchema = z.object({
  ...commonAdminExtraShape,
  nama_seri: z.string().trim().min(1, 'Nama seri terbitan BIG wajib diisi.'),
  volume_edisi: optionalStringField,
  issn: optionalStringField,
  unit_penerbit: optionalStringField,
  isbn: optionalStringField,
  jenis_terbitan: optionalStringField,
  editor_atau_tim_penyusun: optionalStringField,
  nomor_seri_atau_laporan: optionalStringField,
  frekuensi_terbit: optionalStringField,
  status_ketersediaan: optionalStringField,
  lokasi_rak: optionalStringField,
  jumlah_eksemplar: optionalStringField,
  status_akses: optionalStringField,
  doi_atau_url_resmi: optionalStringField,
  abstrak_atau_ringkasan: optionalStringField,
});

const karyaStafExtraSchema = z.object({
  ...commonAdminExtraShape,
  jenjang: z.enum(['S1', 'S2', 'S3']),
  universitas: z.string().trim().min(1, 'Nama universitas wajib diisi.'),
  unit_kerja_staf: optionalStringField,
  nip_penulis: optionalStringField,
  program_studi: optionalStringField,
  fakultas: optionalStringField,
  jenis_karya: optionalStringField,
  pembimbing: optionalStringField,
  abstrak: optionalStringField,
  kata_kunci: optionalStringField,
  doi_atau_url_kampus: optionalStringField,
  status_akses_karya: optionalStringField,
  tanggal_akhir_embargo: optionalStringField,
});

const ebookOaExtraSchema = z.object({
  ...commonAdminExtraShape,
  status_akses: z.string().trim().min(1, 'Status akses wajib diisi.'),
  mode_simpan: z.enum(['lokal', 'link_only']),
  isbn_atau_eisbn: optionalStringField,
  doi: optionalStringField,
  lisensi_oa: optionalStringField,
  platform_sumber: optionalStringField,
  format_file: optionalStringField,
  edisi: optionalStringField,
  jumlah_halaman: optionalStringField,
  tanggal_akses_terakhir: optionalStringField,
  sinopsis: optionalStringField,
});

const payloadSchema = z.discriminatedUnion('collection_type', [
  basePayloadSchema.extend({
    collection_type: z.literal('PETA'),
    extra_metadata: petaExtraSchema,
  }),
  basePayloadSchema.extend({
    collection_type: z.literal('SERI_BIG'),
    extra_metadata: seriBigExtraSchema,
  }),
  basePayloadSchema.extend({
    collection_type: z.literal('KARYA_STAF'),
    extra_metadata: karyaStafExtraSchema,
  }),
  basePayloadSchema
    .extend({
      collection_type: z.literal('EBOOK_OA'),
      extra_metadata: ebookOaExtraSchema,
    })
    .superRefine((data, ctx) => {
      if (data.extra_metadata.mode_simpan === 'link_only') {
        const url = data.external_url ?? '';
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
            message: 'Format URL tidak valid.',
          });
        }
      }
    }),
]);

function normalizeWriteData(
  rawPayload: unknown,
  existingRecord?: CollectionRecord | null
): { writeData: CollectionWriteData; oldFileToDelete: string | null } {
  const parsed = payloadSchema.parse(rawPayload);

  let filePath = existingRecord?.file_path ?? null;
  let fileSizeBytes = existingRecord?.file_size_bytes ?? 0;
  let oldFileToDelete: string | null = null;

  const isLinkOnlyEbook =
    parsed.collection_type === 'EBOOK_OA' && parsed.extra_metadata.mode_simpan === 'link_only';

  if (isLinkOnlyEbook || parsed.remove_attachment) {
    if (filePath) {
      oldFileToDelete = filePath;
    }
    filePath = null;
    fileSizeBytes = 0;
  } else if (parsed.source_file_path) {
    const copied = copyAttachmentToStorage(
      parsed.source_file_path,
      parsed.collection_type,
      parsed.publish_year
    );
    if (filePath && filePath !== copied.relativePath) {
      oldFileToDelete = filePath;
    }
    filePath = copied.relativePath;
    fileSizeBytes = copied.fileSizeBytes;
  }

  return {
    writeData: {
      collection_type: parsed.collection_type,
      title: parsed.title,
      author_or_creator: parsed.author_or_creator,
      publisher: parsed.publisher,
      publish_year: parsed.publish_year,
      call_number: parsed.call_number,
      ddc_code: parsed.ddc_code,
      subject_or_region: parsed.subject_or_region,
      physical_desc: parsed.physical_desc,
      rda_content_type: parsed.rda_content_type,
      rda_media_type: parsed.rda_media_type,
      rda_carrier_type: parsed.rda_carrier_type,
      file_path: filePath,
      file_size_bytes: fileSizeBytes,
      external_url: parsed.external_url,
      extra_metadata: JSON.stringify(parsed.extra_metadata),
      notes: parsed.notes,
    },
    oldFileToDelete,
  };
}

function formatValidationError(error: unknown, fallbackMessage: string): string {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join(' ');
  }
  return error instanceof Error ? error.message : fallbackMessage;
}

/**
 * Lists catalog records with optional search and filter parameters.
 */
export function handleListCollections(
  filter?: CollectionFilterParams
): IpcResponse<CollectionRecord[]> {
  try {
    const records = listCollections(filter);
    return {
      success: true,
      data: records,
      message: 'Daftar koleksi berhasil dimuat.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal memuat daftar koleksi.'),
    };
  }
}

/**
 * Lists paginated catalog records with optional search and filter parameters.
 */
export function handleListCollectionsPaged(
  filter?: CollectionFilterParams
): IpcResponse<PaginatedCollectionsResult> {
  try {
    const result = listCollectionsPaged(filter);
    return {
      success: true,
      data: result,
      message: 'Daftar koleksi halaman berhasil dimuat.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal memuat daftar koleksi.'),
    };
  }
}

/**
 * Fetches a single catalog record by ID.
 */
export function handleGetCollectionById(id: number): IpcResponse<CollectionRecord> {
  try {
    const record = getCollectionById(id);
    if (!record) {
      return {
        success: false,
        data: null,
        message: 'Data koleksi tidak ditemukan.',
      };
    }
    return {
      success: true,
      data: record,
      message: 'Detail koleksi berhasil dimuat.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal memuat detail koleksi.'),
    };
  }
}

/**
 * Validates and creates a new catalog record.
 */
export function handleCreateCollection(rawPayload: unknown): IpcResponse<CollectionRecord> {
  try {
    const { writeData } = normalizeWriteData(rawPayload, null);
    const created = createCollection(writeData);
    return {
      success: true,
      data: created,
      message: 'Koleksi baru berhasil disimpan.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal menyimpan koleksi baru.'),
    };
  }
}

/**
 * Validates and updates an existing catalog record.
 */
export function handleUpdateCollection(
  id: number,
  rawPayload: unknown
): IpcResponse<CollectionRecord> {
  try {
    const existing = getCollectionById(id);
    if (!existing) {
      return {
        success: false,
        data: null,
        message: 'Data koleksi yang akan diperbarui tidak ditemukan.',
      };
    }

    const { writeData, oldFileToDelete } = normalizeWriteData(rawPayload, existing);
    const updated = updateCollection(id, writeData);
    if (!updated) {
      return {
        success: false,
        data: null,
        message: 'Data koleksi yang akan diperbarui tidak ditemukan.',
      };
    }

    if (oldFileToDelete) {
      deleteStorageFile(oldFileToDelete);
    }

    return {
      success: true,
      data: updated,
      message: 'Perubahan koleksi berhasil disimpan.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal memperbarui koleksi.'),
    };
  }
}

/**
 * Toggles the hidden state (is_hidden) of a collection record.
 */
export function handleSetCollectionHidden(
  id: number,
  isHidden: boolean
): IpcResponse<CollectionRecord> {
  try {
    const updated = setCollectionHidden(id, isHidden);
    if (!updated) {
      return {
        success: false,
        data: null,
        message: 'Data koleksi tidak ditemukan.',
      };
    }
    return {
      success: true,
      data: updated,
      message: isHidden
        ? 'Koleksi berhasil disembunyikan dari tampilan pengguna.'
        : 'Koleksi kembali ditampilkan ke pengguna.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal mengubah visibilitas koleksi.'),
    };
  }
}

/**
 * Deletes a catalog record by ID and cleans up its physical attachment file if present.
 */
export function handleDeleteCollection(id: number): IpcResponse<boolean> {
  try {
    const existing = getCollectionById(id);
    if (!existing) {
      return {
        success: false,
        data: false,
        message: 'Data koleksi tidak ditemukan.',
      };
    }

    const deleted = deleteCollection(id);
    if (!deleted) {
      return {
        success: false,
        data: false,
        message: 'Data koleksi tidak ditemukan.',
      };
    }

    if (existing.file_path) {
      deleteStorageFile(existing.file_path);
    }

    return {
      success: true,
      data: true,
      message: 'Koleksi berhasil dihapus.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: formatValidationError(error, 'Gagal menghapus koleksi.'),
    };
  }
}
