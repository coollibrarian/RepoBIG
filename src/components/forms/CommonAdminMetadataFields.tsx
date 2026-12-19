import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';

export interface CommonAdminMetadataFieldsProps {
  register: UseFormRegister<CollectionFormValues>;
  idPrefix: string;
}

/**
 * Shared administrative library metadata fields reused across all four collection pillars.
 */
export function CommonAdminMetadataFields({
  register,
  idPrefix,
}: CommonAdminMetadataFieldsProps): ReactElement {
  return (
    <div className="border-t border-slate-200 pt-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-600">
        Metadata Administratif & Perolehan
      </h4>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Bahasa" htmlFor={`${idPrefix}-bahasa`}>
          <select
            id={`${idPrefix}-bahasa`}
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.bahasa')}
          >
            <option value="">-- Pilih Bahasa --</option>
            <option value="Indonesia">Indonesia</option>
            <option value="Inggris">Inggris</option>
            <option value="Dwibahasa">Dwibahasa (ID / EN)</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </FormField>

        <FormField label="Sumber Perolehan" htmlFor={`${idPrefix}-sumber-perolehan`}>
          <select
            id={`${idPrefix}-sumber-perolehan`}
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.sumber_perolehan')}
          >
            <option value="">-- Pilih Sumber --</option>
            <option value="Wajib Serah Internal">Wajib Serah Internal</option>
            <option value="Hibah">Hibah</option>
            <option value="Pembelian">Pembelian</option>
            <option value="Unduhan OA">Unduhan OA</option>
            <option value="Tukar Menukar">Tukar Menukar</option>
          </select>
        </FormField>

        <FormField label="Nomor Induk / Inventaris" htmlFor={`${idPrefix}-nomor-induk`}>
          <input
            id={`${idPrefix}-nomor-induk`}
            type="text"
            placeholder="Contoh: INV-2026-0012"
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.nomor_induk')}
          />
        </FormField>

        <FormField label="Tanggal Inventaris" htmlFor={`${idPrefix}-tanggal-inventaris`}>
          <input
            id={`${idPrefix}-tanggal-inventaris`}
            type="date"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.tanggal_inventaris')}
          />
        </FormField>
      </div>
    </div>
  );
}
