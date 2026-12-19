import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';
import { CommonAdminMetadataFields } from './CommonAdminMetadataFields';

export interface SeriBigMetadataFieldsProps {
  register: UseFormRegister<CollectionFormValues>;
  errors: FieldErrors<Extract<CollectionFormValues, { collection_type: 'SERI_BIG' }>>;
}

/**
 * Serial and institutional publication metadata fields specific to the SERI_BIG pillar.
 */
export function SeriBigMetadataFields({
  register,
  errors,
}: SeriBigMetadataFieldsProps): ReactElement {
  const extraErrors = errors.extra_metadata;

  return (
    <div className="space-y-5">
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
          label="Jenis Terbitan"
          htmlFor="seri-jenis-terbitan"
          error={extraErrors?.jenis_terbitan?.message}
        >
          <select
            id="seri-jenis-terbitan"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.jenis_terbitan')}
          >
            <option value="">-- Pilih Jenis --</option>
            <option value="Buku">Buku</option>
            <option value="Monograf">Monograf</option>
            <option value="Jurnal">Jurnal</option>
            <option value="Buletin">Buletin</option>
            <option value="Prosiding">Prosiding</option>
            <option value="Pedoman/SOP">Pedoman / SOP</option>
            <option value="Atlas">Atlas</option>
            <option value="Laporan Tahunan">Laporan Tahunan</option>
          </select>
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

        <FormField
          label="Nomor Seri / Laporan Internal"
          htmlFor="seri-nomor-laporan"
          error={extraErrors?.nomor_seri_atau_laporan?.message}
        >
          <input
            id="seri-nomor-laporan"
            type="text"
            placeholder="Contoh: Seri Pedoman No. 04/2025"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.nomor_seri_atau_laporan')}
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

        <FormField label="ISBN" htmlFor="seri-isbn" error={extraErrors?.isbn?.message}>
          <input
            id="seri-isbn"
            type="text"
            placeholder="Contoh: 978-979-xxxx-xx-x"
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.isbn')}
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

        <FormField
          label="Editor / Tim Penyusun"
          htmlFor="seri-editor"
          error={extraErrors?.editor_atau_tim_penyusun?.message}
        >
          <input
            id="seri-editor"
            type="text"
            placeholder="Contoh: Tim Pusat Pemetaan Rupabumi"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.editor_atau_tim_penyusun')}
          />
        </FormField>

        <FormField
          label="Frekuensi Terbit"
          htmlFor="seri-frekuensi"
          error={extraErrors?.frekuensi_terbit?.message}
        >
          <select
            id="seri-frekuensi"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.frekuensi_terbit')}
          >
            <option value="">-- Pilih Frekuensi --</option>
            <option value="Tahunan">Tahunan</option>
            <option value="Semesteran">Semesteran</option>
            <option value="Triwulan">Triwulan</option>
            <option value="Bulanan">Bulanan</option>
            <option value="Tidak Berkala">Tidak Berkala</option>
          </select>
        </FormField>

        <FormField
          label="Status Ketersediaan"
          htmlFor="seri-ketersediaan"
          error={extraErrors?.status_ketersediaan?.message}
        >
          <select
            id="seri-ketersediaan"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.status_ketersediaan')}
          >
            <option value="">-- Pilih Ketersediaan --</option>
            <option value="Cetak">Cetak</option>
            <option value="Digital">Digital</option>
            <option value="Keduanya">Keduanya (Cetak & Digital)</option>
          </select>
        </FormField>

        <FormField
          label="Lokasi Rak Fisik"
          htmlFor="seri-lokasi-rak"
          error={extraErrors?.lokasi_rak?.message}
        >
          <input
            id="seri-lokasi-rak"
            type="text"
            placeholder="Contoh: Rak BIG-02"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.lokasi_rak')}
          />
        </FormField>

        <FormField
          label="Jumlah Eksemplar"
          htmlFor="seri-eksemplar"
          error={extraErrors?.jumlah_eksemplar?.message}
        >
          <input
            id="seri-eksemplar"
            type="text"
            placeholder="Contoh: 3"
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.jumlah_eksemplar')}
          />
        </FormField>

        <FormField
          label="Status Akses"
          htmlFor="seri-status-akses"
          error={extraErrors?.status_akses?.message}
        >
          <select
            id="seri-status-akses"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.status_akses')}
          >
            <option value="">-- Pilih Status Akses --</option>
            <option value="Umum/Terbuka">Umum / Terbuka</option>
            <option value="Internal">Internal</option>
            <option value="Terbatas/Embargo">Terbatas / Embargo</option>
          </select>
        </FormField>

        <FormField
          label="DOI / URL Publikasi Resmi"
          htmlFor="seri-doi-url"
          error={extraErrors?.doi_atau_url_resmi?.message}
        >
          <input
            id="seri-doi-url"
            type="text"
            placeholder="Contoh: https://big.go.id/publikasi/..."
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.doi_atau_url_resmi')}
          />
        </FormField>

        <FormField
          label="Abstrak / Ringkasan"
          htmlFor="seri-abstrak"
          error={extraErrors?.abstrak_atau_ringkasan?.message}
          className="md:col-span-2"
        >
          <textarea
            id="seri-abstrak"
            rows={3}
            placeholder="Deskripsi singkat isi buku atau terbitan..."
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.abstrak_atau_ringkasan')}
          />
        </FormField>
      </div>

      <CommonAdminMetadataFields register={register} idPrefix="seri" />
    </div>
  );
}
