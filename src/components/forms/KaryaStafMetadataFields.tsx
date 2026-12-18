import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';

export interface KaryaStafMetadataFieldsProps {
  register: UseFormRegister<CollectionFormValues>;
  errors: FieldErrors<Extract<CollectionFormValues, { collection_type: 'KARYA_STAF' }>>;
}

/**
 * Academic thesis/dissertation metadata fields specific to KARYA_STAF.
 */
export function KaryaStafMetadataFields({
  register,
  errors,
}: KaryaStafMetadataFieldsProps): ReactElement {
  const extraErrors = errors.extra_metadata;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <FormField
        label="Jenjang Pendidikan"
        htmlFor="karya-jenjang"
        required
        error={extraErrors?.jenjang?.message}
      >
        <select
          id="karya-jenjang"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.jenjang')}
        >
          <option value="S1">S1 (Skripsi)</option>
          <option value="S2">S2 (Tesis)</option>
          <option value="S3">S3 (Disertasi)</option>
        </select>
      </FormField>

      <FormField
        label="Nama Universitas"
        htmlFor="karya-universitas"
        required
        error={extraErrors?.universitas?.message}
      >
        <input
          id="karya-universitas"
          type="text"
          placeholder="Contoh: Universitas Gadjah Mada"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.universitas')}
        />
      </FormField>

      <FormField
        label="Unit Kerja Staf di BIG"
        htmlFor="karya-unit"
        error={extraErrors?.unit_kerja_staf?.message}
        className="md:col-span-2"
      >
        <input
          id="karya-unit"
          type="text"
          placeholder="Contoh: Pusat Pengembangan Kompetensi Informasi Geospasial (PKIG)"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.unit_kerja_staf')}
        />
      </FormField>
    </div>
  );
}
