import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';

export interface SeriBigMetadataFieldsProps {
  register: UseFormRegister<CollectionFormValues>;
  errors: FieldErrors<Extract<CollectionFormValues, { collection_type: 'SERI_BIG' }>>;
}

/**
 * Serial publication metadata fields specific to the SERI_BIG collection pillar.
 */
export function SeriBigMetadataFields({
  register,
  errors,
}: SeriBigMetadataFieldsProps): ReactElement {
  const extraErrors = errors.extra_metadata;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <FormField
        label="Nama Seri Terbitan"
        htmlFor="seri-nama"
        required
        error={extraErrors?.nama_seri?.message}
      >
        <input
          id="seri-nama"
          type="text"
          placeholder="Contoh: Majalah Geomatika"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.nama_seri')}
        />
      </FormField>

      <FormField
        label="Volume / Nomor Edisi"
        htmlFor="seri-volume"
        error={extraErrors?.volume_edisi?.message}
      >
        <input
          id="seri-volume"
          type="text"
          placeholder="Contoh: Vol. 30 No. 1"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.volume_edisi')}
        />
      </FormField>

      <FormField label="ISSN" htmlFor="seri-issn" error={extraErrors?.issn?.message}>
        <input
          id="seri-issn"
          type="text"
          placeholder="Contoh: 2502-2180"
          className={cn(INPUT_CLASS_NAME, 'font-mono')}
          {...register('extra_metadata.issn')}
        />
      </FormField>

      <FormField
        label="Unit Penerbit di BIG"
        htmlFor="seri-unit"
        error={extraErrors?.unit_penerbit?.message}
      >
        <input
          id="seri-unit"
          type="text"
          placeholder="Contoh: PKIG / Pusat Penelitian"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.unit_penerbit')}
        />
      </FormField>
    </div>
  );
}
