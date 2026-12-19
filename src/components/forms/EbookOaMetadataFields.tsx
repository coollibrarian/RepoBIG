import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';
import { CommonAdminMetadataFields } from './CommonAdminMetadataFields';

export interface EbookOaMetadataFieldsProps {
  register: UseFormRegister<CollectionFormValues>;
  errors: FieldErrors<Extract<CollectionFormValues, { collection_type: 'EBOOK_OA' }>>;
}

/**
 * Open-access e-book metadata fields specific to the EBOOK_OA pillar.
 */
export function EbookOaMetadataFields({
  register,
  errors,
}: EbookOaMetadataFieldsProps): ReactElement {
  const extraErrors = errors.extra_metadata;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField
          label="Status Akses"
          htmlFor="ebook-status"
          required
          error={extraErrors?.status_akses?.message}
        >
          <input
            id="ebook-status"
            type="text"
            placeholder="Open Access"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.status_akses')}
          />
        </FormField>

        <FormField
          label="Mode Simpan"
          htmlFor="ebook-mode"
          required
          error={extraErrors?.mode_simpan?.message}
          hint="Pilih Link-Only jika hanya menyimpan tautan web resmi BIG."
        >
          <select
            id="ebook-mode"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.mode_simpan')}
          >
            <option value="link_only">Link-Only (Tautan URL Sumber)</option>
            <option value="lokal">Salinan PDF Lokal</option>
          </select>
        </FormField>

        <FormField
          label="Tautan Sumber Web BIG (URL)"
          htmlFor="ebook-url"
          error={errors.external_url?.message}
          className="md:col-span-2"
        >
          <input
            id="ebook-url"
            type="url"
            placeholder="https://tanahair.indonesia.go.id/..."
            className={INPUT_CLASS_NAME}
            {...register('external_url')}
          />
        </FormField>

        <FormField
          label="ISBN / e-ISBN"
          htmlFor="ebook-isbn"
          error={extraErrors?.isbn_atau_eisbn?.message}
        >
          <input
            id="ebook-isbn"
            type="text"
            placeholder="Contoh: 978-602-xxxx-xx-x"
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.isbn_atau_eisbn')}
          />
        </FormField>

        <FormField label="DOI" htmlFor="ebook-doi" error={extraErrors?.doi?.message}>
          <input
            id="ebook-doi"
            type="text"
            placeholder="Contoh: 10.1007/978-..."
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.doi')}
          />
        </FormField>

        <FormField
          label="Lisensi Open Access"
          htmlFor="ebook-lisensi"
          error={extraErrors?.lisensi_oa?.message}
        >
          <select
            id="ebook-lisensi"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.lisensi_oa')}
          >
            <option value="">-- Pilih Lisensi --</option>
            <option value="CC BY">CC BY</option>
            <option value="CC BY-NC">CC BY-NC</option>
            <option value="CC BY-SA">CC BY-SA</option>
            <option value="CC BY-NC-ND">CC BY-NC-ND</option>
            <option value="CC0">CC0 (Dedikasi Publik)</option>
            <option value="Domain Publik">Domain Publik</option>
          </select>
        </FormField>

        <FormField
          label="Platform / Sumber E-Book"
          htmlFor="ebook-platform"
          error={extraErrors?.platform_sumber?.message}
        >
          <input
            id="ebook-platform"
            type="text"
            placeholder="Contoh: DOAB, Perpusnas, Springer Open"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.platform_sumber')}
          />
        </FormField>

        <FormField
          label="Format File"
          htmlFor="ebook-format"
          error={extraErrors?.format_file?.message}
        >
          <select
            id="ebook-format"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.format_file')}
          >
            <option value="">-- Pilih Format --</option>
            <option value="PDF">PDF</option>
            <option value="EPUB">EPUB</option>
            <option value="HTML">HTML</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </FormField>

        <FormField label="Edisi" htmlFor="ebook-edisi" error={extraErrors?.edisi?.message}>
          <input
            id="ebook-edisi"
            type="text"
            placeholder="Contoh: Edisi ke-2"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.edisi')}
          />
        </FormField>

        <FormField
          label="Jumlah Halaman"
          htmlFor="ebook-halaman"
          error={extraErrors?.jumlah_halaman?.message}
        >
          <input
            id="ebook-halaman"
            type="text"
            placeholder="Contoh: 248 hlm."
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.jumlah_halaman')}
          />
        </FormField>

        <FormField
          label="Tanggal Akses Terakhir (Verifikasi URL)"
          htmlFor="ebook-tanggal-akses"
          error={extraErrors?.tanggal_akses_terakhir?.message}
        >
          <input
            id="ebook-tanggal-akses"
            type="date"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.tanggal_akses_terakhir')}
          />
        </FormField>

        <FormField
          label="Sinopsis"
          htmlFor="ebook-sinopsis"
          error={extraErrors?.sinopsis?.message}
          className="md:col-span-2"
        >
          <textarea
            id="ebook-sinopsis"
            rows={3}
            placeholder="Ringkasan singkat isi e-book..."
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.sinopsis')}
          />
        </FormField>
      </div>

      <CommonAdminMetadataFields register={register} idPrefix="ebook" />
    </div>
  );
}
