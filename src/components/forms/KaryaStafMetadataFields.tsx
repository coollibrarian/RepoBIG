import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';
import { CommonAdminMetadataFields } from './CommonAdminMetadataFields';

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
    <div className="space-y-5">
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
          label="Jenis Karya Ilmiah"
          htmlFor="karya-jenis"
          error={extraErrors?.jenis_karya?.message}
        >
          <select
            id="karya-jenis"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.jenis_karya')}
          >
            <option value="">-- Pilih Jenis Karya --</option>
            <option value="Skripsi">Skripsi</option>
            <option value="Tesis">Tesis</option>
            <option value="Disertasi">Disertasi</option>
            <option value="Artikel Jurnal">Artikel Jurnal</option>
            <option value="Prosiding">Prosiding</option>
            <option value="Laporan Tugas Belajar">Laporan Tugas Belajar</option>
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
          label="Fakultas"
          htmlFor="karya-fakultas"
          error={extraErrors?.fakultas?.message}
        >
          <input
            id="karya-fakultas"
            type="text"
            placeholder="Contoh: Fakultas Teknik"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.fakultas')}
          />
        </FormField>

        <FormField
          label="Program Studi"
          htmlFor="karya-prodi"
          error={extraErrors?.program_studi?.message}
        >
          <input
            id="karya-prodi"
            type="text"
            placeholder="Contoh: Teknik Geodesi"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.program_studi')}
          />
        </FormField>

        <FormField
          label="NIP Penulis / Staf"
          htmlFor="karya-nip"
          error={extraErrors?.nip_penulis?.message}
        >
          <input
            id="karya-nip"
            type="text"
            placeholder="Contoh: 199001012015011001"
            className={cn(INPUT_CLASS_NAME, 'font-mono')}
            {...register('extra_metadata.nip_penulis')}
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

        <FormField
          label="Dosen Pembimbing / Promotor"
          htmlFor="karya-pembimbing"
          error={extraErrors?.pembimbing?.message}
        >
          <input
            id="karya-pembimbing"
            type="text"
            placeholder="Contoh: Dr. Nama Pembimbing"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.pembimbing')}
          />
        </FormField>

        <FormField
          label="Kata Kunci (Keywords)"
          htmlFor="karya-kata-kunci"
          error={extraErrors?.kata_kunci?.message}
        >
          <input
            id="karya-kata-kunci"
            type="text"
            placeholder="Contoh: LiDAR, DEMNAS, Peta Dasar"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.kata_kunci')}
          />
        </FormField>

        <FormField
          label="Status Akses Karya"
          htmlFor="karya-status-akses"
          error={extraErrors?.status_akses_karya?.message}
        >
          <select
            id="karya-status-akses"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.status_akses_karya')}
          >
            <option value="">-- Pilih Status Akses --</option>
            <option value="Terbuka">Terbuka (Full-Text)</option>
            <option value="Internal">Internal BIG</option>
            <option value="Embargo">Embargo (Abstrak Saja)</option>
          </select>
        </FormField>

        <FormField
          label="Tanggal Akhir Embargo"
          htmlFor="karya-akhir-embargo"
          error={extraErrors?.tanggal_akhir_embargo?.message}
          hint="Isi jika status akses karya adalah Embargo."
        >
          <input
            id="karya-akhir-embargo"
            type="date"
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.tanggal_akhir_embargo')}
          />
        </FormField>

        <FormField
          label="DOI / URL Repositori Kampus"
          htmlFor="karya-doi-url"
          error={extraErrors?.doi_atau_url_kampus?.message}
          className="md:col-span-2"
        >
          <input
            id="karya-doi-url"
            type="text"
            placeholder="Contoh: https://etd.repository.ugm.ac.id/..."
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.doi_atau_url_kampus')}
          />
        </FormField>

        <FormField
          label="Abstrak"
          htmlFor="karya-abstrak"
          error={extraErrors?.abstrak?.message}
          className="md:col-span-2"
        >
          <textarea
            id="karya-abstrak"
            rows={4}
            placeholder="Ringkasan penelitian / abstrak karya ilmiah..."
            className={INPUT_CLASS_NAME}
            {...register('extra_metadata.abstrak')}
          />
        </FormField>
      </div>

      <CommonAdminMetadataFields register={register} idPrefix="karya" />
    </div>
  );
}
