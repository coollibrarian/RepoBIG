import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';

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
    </div>
  );
}
