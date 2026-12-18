import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';

export interface PetaMetadataFieldsProps {
  register: UseFormRegister<CollectionFormValues>;
  errors: FieldErrors<Extract<CollectionFormValues, { collection_type: 'PETA' }>>;
}

/**
 * Cartographic metadata fields specific to the PETA collection pillar.
 */
export function PetaMetadataFields({ register, errors }: PetaMetadataFieldsProps): ReactElement {
  const extraErrors = errors.extra_metadata;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <FormField
        label="Skala Peta"
        htmlFor="peta-skala"
        required
        error={extraErrors?.skala?.message}
      >
        <input
          id="peta-skala"
          type="text"
          placeholder="Contoh: 1:25.000"
          className={cn(INPUT_CLASS_NAME, 'font-mono')}
          {...register('extra_metadata.skala')}
        />
      </FormField>

      <FormField
        label="Nomor Lembar Peta (NLP)"
        htmlFor="peta-nlp"
        required
        error={extraErrors?.nlp?.message}
      >
        <input
          id="peta-nlp"
          type="text"
          placeholder="Contoh: 1209-143"
          className={cn(INPUT_CLASS_NAME, 'font-mono')}
          {...register('extra_metadata.nlp')}
        />
      </FormField>

      <FormField label="Proyeksi" htmlFor="peta-proyeksi" error={extraErrors?.proyeksi?.message}>
        <input
          id="peta-proyeksi"
          type="text"
          placeholder="Contoh: UTM Zona 48S"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.proyeksi')}
        />
      </FormField>

      <FormField label="Datum" htmlFor="peta-datum" error={extraErrors?.datum?.message}>
        <input
          id="peta-datum"
          type="text"
          placeholder="Contoh: SRGI 2013 / WGS 84"
          className={INPUT_CLASS_NAME}
          {...register('extra_metadata.datum')}
        />
      </FormField>

      <FormField
        label="Koordinat (Bounding Box)"
        htmlFor="peta-koordinat"
        error={extraErrors?.koordinat?.message}
      >
        <input
          id="peta-koordinat"
          type="text"
          placeholder="Contoh: 106°45'00&quot;BT - 106°52'30&quot;BT"
          className={cn(INPUT_CLASS_NAME, 'font-mono')}
          {...register('extra_metadata.koordinat')}
        />
      </FormField>

      <FormField
        label="Tahun Survei / Pemotretan"
        htmlFor="peta-tahun-survei"
        error={extraErrors?.tahun_survei?.message}
      >
        <input
          id="peta-tahun-survei"
          type="text"
          placeholder="Contoh: 2024"
          className={cn(INPUT_CLASS_NAME, 'font-mono')}
          {...register('extra_metadata.tahun_survei')}
        />
      </FormField>
    </div>
  );
}
