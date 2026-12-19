import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileText,
  Paperclip,
  Save,
  ClipboardCheck,
  Trash2,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { CallNumberIcon2D, DdcPickerIcon2D } from '@/components/brand/FeatureIcons2D';
import { DdcPickerModal } from '@/components/forms/DdcPickerModal';
import { EbookOaMetadataFields } from '@/components/forms/EbookOaMetadataFields';
import { KaryaStafMetadataFields } from '@/components/forms/KaryaStafMetadataFields';
import { PetaMetadataFields } from '@/components/forms/PetaMetadataFields';
import { SeriBigMetadataFields } from '@/components/forms/SeriBigMetadataFields';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField, INPUT_CLASS_NAME, TEXTAREA_CLASS_NAME } from '@/components/ui/FormField';
import {
  collectionFormSchema,
  getDefaultValuesForType,
  PETA_RDA_DEFAULTS,
} from '@/schemas/collectionSchema';
import { buildCallNumber } from '@/utils/callNumber';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { FieldErrors } from 'react-hook-form';
import type { CollectionFormValues } from '@/schemas/collectionSchema';
import type { CollectionInputPayload, CollectionRecord } from '@/types/collection';
import type { CollectionType, SelectedFileInfo } from '@/types/ipc';

export type CatalogFormMode = 'create' | 'edit' | 'duplicate';

export interface CatalogFormProps {
  mode?: CatalogFormMode;
  initialRecord?: CollectionRecord | null;
  onSuccess: (savedRecord: CollectionRecord) => void;
  onCancel?: () => void;
}

const PILLAR_OPTIONS: CollectionType[] = ['PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA'];

/**
 * Safely parses stored JSON extra_metadata into a record merged with defaults.
 */
function parseRecordToFormValues(
  record: CollectionRecord,
  mode: CatalogFormMode
): CollectionFormValues {
  const defaults = getDefaultValuesForType(record.collection_type);
  let parsedExtra: Record<string, unknown> = {};
  try {
    const raw = JSON.parse(record.extra_metadata || '{}') as unknown;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      parsedExtra = raw as Record<string, unknown>;
    }
  } catch {
    parsedExtra = {};
  }

  const mergedExtra = {
    ...defaults.extra_metadata,
    ...parsedExtra,
  };

  if (mode === 'duplicate' && record.collection_type === 'PETA') {
    (mergedExtra as Record<string, unknown>).nlp = '';
  }

  return {
    ...defaults,
    collection_type: record.collection_type,
    title: mode === 'duplicate' ? `${record.title} (Salinan)` : record.title,
    author_or_creator: record.author_or_creator ?? '',
    publisher: record.publisher ?? '',
    publish_year: record.publish_year,
    call_number: mode === 'duplicate' ? '' : (record.call_number ?? ''),
    ddc_code: record.ddc_code ?? defaults.ddc_code,
    subject_or_region: record.subject_or_region ?? '',
    physical_desc: record.physical_desc ?? '',
    rda_content_type: record.rda_content_type ?? defaults.rda_content_type,
    rda_media_type: record.rda_media_type ?? defaults.rda_media_type,
    rda_carrier_type: record.rda_carrier_type ?? defaults.rda_carrier_type,
    external_url: record.external_url ?? '',
    notes: record.notes ?? '',
    extra_metadata: mergedExtra,
  } as CollectionFormValues;
}

/**
 * Dynamic 4-pillar cataloguing form supporting Create, Edit, and Duplicate modes.
 */
export function CatalogForm({
  mode = 'create',
  initialRecord = null,
  onSuccess,
  onCancel,
}: CatalogFormProps): ReactElement {
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingFile, setPendingFile] = useState<SelectedFileInfo | null>(null);
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);

  const [isDdcPickerOpen, setIsDdcPickerOpen] = useState(false);

  const initialValues = initialRecord
    ? parseRecordToFormValues(initialRecord, mode)
    : getDefaultValuesForType('PETA');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionFormSchema),
    defaultValues: initialValues,
  });

  useEffect(() => {
    const nextValues = initialRecord
      ? parseRecordToFormValues(initialRecord, mode)
      : getDefaultValuesForType('PETA');
    reset(nextValues);
    setPendingFile(null);
    setRemoveExistingAttachment(false);
    setSubmitStatus(null);
  }, [initialRecord, mode, reset]);

  const activeType = watch('collection_type');
  const ebookSaveMode = activeType === 'EBOOK_OA' ? watch('extra_metadata.mode_simpan') : undefined;
  const isLinkOnlyEbook = activeType === 'EBOOK_OA' && ebookSaveMode === 'link_only';

  const handleCollectionTypeChange = (nextType: CollectionType): void => {
    const defaults = getDefaultValuesForType(nextType);
    const currentTitle = watch('title');
    const currentAuthor = watch('author_or_creator');
    const currentYear = watch('publish_year');
    const currentRegion = watch('subject_or_region');
    const currentNotes = watch('notes');

    reset({
      ...defaults,
      title: currentTitle,
      author_or_creator: currentAuthor,
      publish_year: currentYear,
      subject_or_region: currentRegion,
      notes: currentNotes,
    });
  };

  const handleSelectAttachment = async (): Promise<void> => {
    const response = await window.repoig.storage.selectFile();
    if (response.success && response.data) {
      setPendingFile(response.data);
      setRemoveExistingAttachment(false);
    }
  };

  const handleAutoFillPetaRda = (): void => {
    setValue('rda_content_type', PETA_RDA_DEFAULTS.rda_content_type);
    setValue('rda_media_type', PETA_RDA_DEFAULTS.rda_media_type);
    setValue('rda_carrier_type', PETA_RDA_DEFAULTS.rda_carrier_type);
    if (!watch('ddc_code')) {
      setValue('ddc_code', '912');
    }
  };

  const handleGenerateCallNumber = (): void => {
    const generated = buildCallNumber({
      collectionType: activeType,
      ddcCode: watch('ddc_code'),
      authorOrCreator: watch('author_or_creator'),
      subjectOrRegion: watch('subject_or_region'),
      title: watch('title'),
    });
    setValue('call_number', generated, { shouldDirty: true });
  };

  const onSubmit = async (values: CollectionFormValues): Promise<void> => {
    setSubmitStatus(null);
    const payload: CollectionInputPayload = {
      collection_type: values.collection_type,
      title: values.title,
      author_or_creator: values.author_or_creator || null,
      publisher: values.publisher || null,
      publish_year: values.publish_year ?? null,
      call_number: values.call_number || null,
      ddc_code: values.ddc_code || null,
      subject_or_region: values.subject_or_region || null,
      physical_desc: values.physical_desc || null,
      rda_content_type: values.rda_content_type || null,
      rda_media_type: values.rda_media_type || null,
      rda_carrier_type: values.rda_carrier_type || null,
      external_url: values.external_url || null,
      source_file_path: !isLinkOnlyEbook ? (pendingFile?.sourcePath ?? null) : null,
      remove_attachment: removeExistingAttachment,
      extra_metadata: values.extra_metadata as Record<string, unknown>,
      notes: values.notes || null,
    };

    try {
      const response =
        mode === 'edit' && initialRecord
          ? await window.repoig.collections.update(initialRecord.id, payload)
          : await window.repoig.collections.create(payload);

      if (response.success && response.data) {
        setSubmitStatus({
          type: 'success',
          text: response.message,
        });
        onSuccess(response.data);
      } else {
        setSubmitStatus({
          type: 'error',
          text: response.message || 'Gagal menyimpan data koleksi.',
        });
      }
    } catch (error) {
      setSubmitStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Terjadi kesalahan saat menyimpan.',
      });
    }
  };

  const headingTitle =
    mode === 'edit'
      ? 'Edit Entri Koleksi'
      : mode === 'duplicate'
        ? 'Duplikat Entri Koleksi'
        : 'Tambah Koleksi Baru';

  return (
    <div className="max-w-[960px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-bold text-[#1E1E1E]">{headingTitle}</h2>
            <Badge tone={activeType}>{COLLECTION_TYPE_LABELS[activeType]}</Badge>
            {mode === 'duplicate' ? (
              <Badge tone="warning">
                <Copy className="mr-1 h-3 w-3" />
                Mode Duplikat
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-[#4A5568]">
            {mode === 'duplicate'
              ? 'Sesuaikan judul dan Nomor Lembar Peta (NLP) untuk menyimpan sebagai entri baru.'
              : 'Lengkapi metadata bibliografi standar dan ruas khusus sesuai pilar koleksi BIG.'}
          </p>
        </div>

        {onCancel ? (
          <Button variant="outline" onClick={onCancel} icon={<ArrowLeft className="h-4 w-4" />}>
            Kembali ke Katalog
          </Button>
        ) : null}
      </div>

      <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-6">
        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">1. Jenis Koleksi</h3>
              <p className="text-xs text-[#5F6B7A]">
                Pilih pilar koleksi untuk menyesuaikan kolom metadata khusus di bawah.
              </p>
            </div>
          </div>

          <FormField label="Jenis Koleksi (4 Pilar BIG)" htmlFor="collection-type" required>
            <select
              id="collection-type"
              value={activeType}
              disabled={mode === 'edit'}
              onChange={(event) => handleCollectionTypeChange(event.target.value as CollectionType)}
              className={INPUT_CLASS_NAME}
            >
              {PILLAR_OPTIONS.map((pillar) => (
                <option key={pillar} value={pillar}>
                  {COLLECTION_TYPE_LABELS[pillar]} ({pillar})
                </option>
              ))}
            </select>
          </FormField>
        </Card>

        <Card className="p-6">
          <h3 className="mb-4 border-b border-[#AEBFD2] pb-3 text-lg font-bold text-[#1E1E1E]">
            2. Metadata Bibliografi Umum
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              label="Judul Koleksi"
              htmlFor="title"
              required
              error={errors.title?.message}
              className="md:col-span-2"
            >
              <input
                id="title"
                type="text"
                placeholder="Contoh: Peta Rupabumi Indonesia Skala 1:25.000 Lembar Cibinong"
                className={INPUT_CLASS_NAME}
                {...register('title')}
              />
            </FormField>

            <FormField
              label="Pengarang / Pembuat / Penyusun"
              htmlFor="author_or_creator"
              error={errors.author_or_creator?.message}
            >
              <input
                id="author_or_creator"
                type="text"
                placeholder="Contoh: Pusat Pemetaan Rupabumi dan Toponim"
                className={INPUT_CLASS_NAME}
                {...register('author_or_creator')}
              />
            </FormField>

            <FormField label="Penerbit" htmlFor="publisher" error={errors.publisher?.message}>
              <input
                id="publisher"
                type="text"
                placeholder="Contoh: Badan Informasi Geospasial"
                className={INPUT_CLASS_NAME}
                {...register('publisher')}
              />
            </FormField>

            <FormField
              label="Tahun Terbit"
              htmlFor="publish_year"
              error={errors.publish_year?.message}
            >
              <input
                id="publish_year"
                type="number"
                placeholder="Contoh: 2024"
                className={cn(INPUT_CLASS_NAME, 'font-mono')}
                {...register('publish_year', {
                  setValueAs: (value: string) => {
                    if (value === '' || value === null || value === undefined) {
                      return null;
                    }
                    const parsed = Number(value);
                    return Number.isNaN(parsed) ? null : parsed;
                  },
                })}
              />
            </FormField>

            <FormField
              label={activeType === 'PETA' ? 'Wilayah / Tajuk Subjek' : 'Tajuk Subjek'}
              htmlFor="subject_or_region"
              error={errors.subject_or_region?.message}
              hint={
                activeType === 'PETA'
                  ? 'Nama wilayah cakupan peta atau tajuk subjek utama.'
                  : 'Gunakan tanda titik koma (;) jika lebih dari satu tajuk subjek.'
              }
            >
              <input
                id="subject_or_region"
                type="text"
                placeholder={
                  activeType === 'PETA'
                    ? 'Contoh: Cibinong, Kabupaten Bogor, Jawa Barat'
                    : 'Contoh: Sistem Informasi Geografis; Penginderaan Jauh'
                }
                className={INPUT_CLASS_NAME}
                {...register('subject_or_region')}
              />
            </FormField>

            <FormField label="Kode DDC" htmlFor="ddc_code" error={errors.ddc_code?.message}>
              <div className="flex items-center gap-2">
                <input
                  id="ddc_code"
                  type="text"
                  placeholder="Contoh: 912"
                  className={cn(INPUT_CLASS_NAME, 'font-mono')}
                  {...register('ddc_code')}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDdcPickerOpen(true)}
                  icon={<DdcPickerIcon2D className="h-4.5 w-4.5" />}
                  className="shrink-0"
                  title="Pilih kode klasifikasi DDC dari direktori offline"
                >
                  Pilih DDC
                </Button>
              </div>
            </FormField>

            <FormField
              label="Nomor Panggil (Call Number)"
              htmlFor="call_number"
              error={errors.call_number?.message}
              hint="Format standar: DDC + 3 huruf tajuk/wilayah + 1 huruf awal judul."
            >
              <div className="flex items-center gap-2">
                <input
                  id="call_number"
                  type="text"
                  placeholder="Contoh: 912 CIB p"
                  className={cn(INPUT_CLASS_NAME, 'font-mono')}
                  {...register('call_number')}
                />
                <Button
                  variant="secondary"
                  onClick={handleGenerateCallNumber}
                  icon={<CallNumberIcon2D className="h-4.5 w-4.5" />}
                  className="shrink-0"
                  title="Buat Nomor Panggil otomatis dari DDC, Wilayah/Pengarang, dan Judul"
                >
                  Buat Nomor Panggil
                </Button>
              </div>
            </FormField>

            <FormField
              label="Deskripsi Fisik"
              htmlFor="physical_desc"
              error={errors.physical_desc?.message}
              className="md:col-span-2"
            >
              <input
                id="physical_desc"
                type="text"
                placeholder="Contoh: 1 lembar peta berwarna : 60 x 75 cm"
                className={INPUT_CLASS_NAME}
                {...register('physical_desc')}
              />
            </FormField>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-3">
            <h3 className="text-lg font-bold text-[#1E1E1E]">
              3. Metadata Khusus: {COLLECTION_TYPE_LABELS[activeType]}
            </h3>
          </div>

          {activeType === 'PETA' ? (
            <PetaMetadataFields
              register={register}
              errors={
                errors as FieldErrors<Extract<CollectionFormValues, { collection_type: 'PETA' }>>
              }
            />
          ) : null}

          {activeType === 'SERI_BIG' ? (
            <SeriBigMetadataFields
              register={register}
              errors={
                errors as FieldErrors<
                  Extract<CollectionFormValues, { collection_type: 'SERI_BIG' }>
                >
              }
            />
          ) : null}

          {activeType === 'KARYA_STAF' ? (
            <KaryaStafMetadataFields
              register={register}
              errors={
                errors as FieldErrors<
                  Extract<CollectionFormValues, { collection_type: 'KARYA_STAF' }>
                >
              }
            />
          ) : null}

          {activeType === 'EBOOK_OA' ? (
            <EbookOaMetadataFields
              register={register}
              errors={
                errors as FieldErrors<
                  Extract<CollectionFormValues, { collection_type: 'EBOOK_OA' }>
                >
              }
            />
          ) : null}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">4. Berkas Digital</h3>
              <p className="text-xs text-[#4F5D6B]">
                Unggah berkas PDF atau gambar peta (JPG, PNG, WebP). Berkas akan disalin rapi ke
                folder penyimpanan aktif.
              </p>
            </div>

            {!isLinkOnlyEbook ? (
              <Button
                variant="outline"
                onClick={() => void handleSelectAttachment()}
                icon={<Paperclip className="h-4 w-4" />}
              >
                Pilih Berkas
              </Button>
            ) : null}
          </div>

          {isLinkOnlyEbook ? (
            <div className="rounded-md border border-[#AEBFD2] bg-[#D5DFE9] px-4 py-3 text-xs text-[#3B4754]">
              Mode simpan <span className="font-semibold text-[#1E1E1E]">Link-Only</span> aktif.
              Untuk melampirkan berkas PDF lokal, ubah Mode Simpan menjadi{' '}
              <span className="font-semibold text-[#1E1E1E]">Salinan PDF Lokal</span> pada bagian
              Metadata Khusus di atas.
            </div>
          ) : pendingFile ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#9ED0AC] bg-[#DCEFE2] px-4 py-3 text-sm text-[#1A6B33]">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0" />
                <div>
                  <div className="font-medium">{pendingFile.fileName}</div>
                  <div className="font-mono text-xs">
                    {formatBytes(pendingFile.fileSizeBytes)} (Siap disalin saat disimpan)
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => setPendingFile(null)}
                icon={<Trash2 className="h-4 w-4" />}
                className="text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                Batal Pilih
              </Button>
            </div>
          ) : mode === 'edit' && initialRecord?.file_path && !removeExistingAttachment ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#AEBFD2] bg-[#D5DFE9] px-4 py-3 text-sm">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-[#0B4F9E]" />
                <div>
                  <div className="font-mono text-xs font-medium text-[#1E1E1E]">
                    {initialRecord.file_path}
                  </div>
                  <div className="font-mono text-xs text-[#4F5D6B]">
                    {formatBytes(initialRecord.file_size_bytes)}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => setRemoveExistingAttachment(true)}
                icon={<Trash2 className="h-4 w-4" />}
                className="text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                Hapus Lampiran
              </Button>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-[#9FB0C4] bg-[#D5DFE9] px-4 py-5 text-center text-xs text-[#4F5D6B]">
              {removeExistingAttachment
                ? 'Lampiran sebelumnya akan dihapus saat perubahan disimpan.'
                : 'Belum ada berkas yang dipilih (opsional).'}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">5. Standar RDA &amp; Catatan</h3>
              <p className="text-xs text-[#5F6B7A]">
                Ruas Content Type, Media Type, dan Carrier Type sesuai standar RDA.
              </p>
            </div>

            {activeType === 'PETA' ? (
              <Button
                variant="secondary"
                onClick={handleAutoFillPetaRda}
                icon={<ClipboardCheck className="h-4 w-4" />}
              >
                Auto-fill RDA Peta
              </Button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField
              label="RDA Content Type (336)"
              htmlFor="rda_content_type"
              error={errors.rda_content_type?.message}
            >
              <input
                id="rda_content_type"
                type="text"
                placeholder="cartographic image"
                className={INPUT_CLASS_NAME}
                {...register('rda_content_type')}
              />
            </FormField>

            <FormField
              label="RDA Media Type (337)"
              htmlFor="rda_media_type"
              error={errors.rda_media_type?.message}
            >
              <input
                id="rda_media_type"
                type="text"
                placeholder="unmediated"
                className={INPUT_CLASS_NAME}
                {...register('rda_media_type')}
              />
            </FormField>

            <FormField
              label="RDA Carrier Type (338)"
              htmlFor="rda_carrier_type"
              error={errors.rda_carrier_type?.message}
            >
              <input
                id="rda_carrier_type"
                type="text"
                placeholder="sheet"
                className={INPUT_CLASS_NAME}
                {...register('rda_carrier_type')}
              />
            </FormField>

            <FormField
              label="Catatan Tambahan"
              htmlFor="notes"
              error={errors.notes?.message}
              className="md:col-span-3"
            >
              <textarea
                id="notes"
                rows={3}
                placeholder="Catatan kondisi fisik, edisi, atau keterangan tambahan lainnya..."
                className={TEXTAREA_CLASS_NAME}
                {...register('notes')}
              />
            </FormField>
          </div>
        </Card>

        {submitStatus ? (
          <div
            className={
              submitStatus.type === 'success'
                ? 'flex items-center gap-2 rounded-md border border-[#BBE2C6] bg-[#ECF7EF] px-4 py-3 text-sm text-[#1F7A3A]'
                : 'rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]'
            }
          >
            {submitStatus.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
            <span>{submitStatus.text}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3">
          {onCancel ? (
            <Button variant="outline" onClick={onCancel}>
              Batal
            </Button>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            icon={<Save className="h-4 w-4" />}
          >
            {isSubmitting
              ? 'Menyimpan...'
              : mode === 'edit'
                ? 'Simpan Perubahan'
                : 'Simpan Koleksi'}
          </Button>
        </div>
      </form>

      <DdcPickerModal
        isOpen={isDdcPickerOpen}
        currentCode={watch('ddc_code') ?? ''}
        onSelect={(code) => setValue('ddc_code', code, { shouldDirty: true, shouldValidate: true })}
        onClose={() => setIsDdcPickerOpen(false)}
      />
    </div>
  );
}
