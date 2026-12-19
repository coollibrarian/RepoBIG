import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';
import { CommonAdminMetadataFields } from './CommonAdminMetadataFields';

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
    <div className="space-y-5">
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

        <FormField
          label="Bentuk Peta"
          htmlFor="peta-bentuk"
          error={extraErrors?.bentuk_peta?.message}
        >
          <select
            id="peta-bentuk"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.bentuk_peta')}
          >
            <option value="">-- Pilih Bentuk --</option>
            <option value="Fisik (Cetak)">Fisik (Cetak)</option>
            <option value="Digital">Digital</option>
            <option value="Keduanya">Keduanya (Fisik & Digital)</option>
          </select>
        </FormField>

        <FormField
          label="Jenis Peta"
          htmlFor="peta-jenis"
          error={extraErrors?.jenis_peta?.message}
        >
          <select
            id="peta-jenis"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.jenis_peta')}
          >
            <option value="">-- Pilih Jenis --</option>
            <option value="RBI">RBI (Rupa Bumi Indonesia)</option>
            <option value="Tematik">Tematik</option>
            <option value="Topografi">Topografi</option>
            <option value="Atlas">Atlas</option>
            <option value="Foto Udara">Foto Udara</option>
            <option value="Citra Satelit">Citra Satelit</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </FormField>

        <FormField
          label="Edisi Peta"
          htmlFor="peta-edisi"
          error={extraErrors?.edisi_peta?.message}
        >
          <input
            id="peta-edisi"
            type="text"
            placeholder="Contoh: Edisi 1 - 2024"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.edisi_peta')}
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
          label="Sistem Koordinat"
          htmlFor="peta-sistem-koordinat"
          error={extraErrors?.sistem_koordinat?.message}
        >
          <input
            id="peta-sistem-koordinat"
            type="text"
            placeholder="Contoh: Geografis / UTM Zona 48S"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.sistem_koordinat')}
          />
        </FormField>

        <FormField
          label="Kode EPSG"
          htmlFor="peta-epsg"
          error={extraErrors?.kode_epsg?.message}
        >
          <input
            id="peta-epsg"
            type="text"
            placeholder="Contoh: EPSG:4326 atau EPSG:32748"
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.kode_epsg')}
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
          label="Wilayah Cakupan"
          htmlFor="peta-wilayah"
          error={extraErrors?.wilayah_cakupan?.message}
        >
          <input
            id="peta-wilayah"
            type="text"
            placeholder="Contoh: Jawa Barat, Kab. Bogor"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.wilayah_cakupan')}
          />
        </FormField>

        <FormField
          label="Ukuran Lembar (Fisik)"
          htmlFor="peta-ukuran-lembar"
          error={extraErrors?.ukuran_lembar?.message}
        >
          <input
            id="peta-ukuran-lembar"
            type="text"
            placeholder="Contoh: 60 × 75 cm"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.ukuran_lembar')}
          />
        </FormField>

        <FormField
          label="Nomor Rak / Laci Peta"
          htmlFor="peta-nomor-rak-laci"
          error={extraErrors?.nomor_rak_laci?.message}
        >
          <input
            id="peta-nomor-rak-laci"
            type="text"
            placeholder="Contoh: Laci Peta A-03"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.nomor_rak_laci')}
          />
        </FormField>

        <FormField
          label="Format File Digital"
          htmlFor="peta-format-file"
          error={extraErrors?.format_file_digital?.message}
        >
          <select
            id="peta-format-file"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.format_file_digital')}
          >
            <option value="">-- Pilih Format --</option>
            <option value="GeoTIFF">GeoTIFF</option>
            <option value="PDF">PDF</option>
            <option value="JPG">JPG / JPEG</option>
            <option value="PNG">PNG</option>
            <option value="SHP">SHP (Shapefile)</option>
            <option value="GeoPackage">GeoPackage (.gpkg)</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </FormField>

        <FormField
          label="Resolusi (DPI / Spasial)"
          htmlFor="peta-resolusi"
          error={extraErrors?.resolusi_dpi?.message}
        >
          <input
            id="peta-resolusi"
            type="text"
            placeholder="Contoh: 300 dpi atau 0,5 m"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.resolusi_dpi')}
          />
        </FormField>

        <FormField
          label="Lisensi / Status Distribusi"
          htmlFor="peta-lisensi"
          error={extraErrors?.lisensi_distribusi?.message}
          className="md:col-span-2"
        >
          <select
            id="peta-lisensi"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.lisensi_distribusi')}
          >
            <option value="">-- Pilih Status Distribusi --</option>
            <option value="Terbuka">Terbuka (Umum)</option>
            <option value="Internal">Internal BIG</option>
            <option value="Terbatas">Terbatas / Rahasia</option>
          </select>
        </FormField>
      </div>

      <CommonAdminMetadataFields register={register} idPrefix="peta" />
    </div>
  );
}
