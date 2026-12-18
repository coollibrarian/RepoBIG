import type { CollectionType } from './ipc';

export interface PetaExtraMetadata {
  skala: string;
  proyeksi: string;
  datum: string;
  koordinat: string;
  nlp: string;
  tahun_survei: string;
}

export interface SeriBigExtraMetadata {
  nama_seri: string;
  volume_edisi: string;
  issn: string;
  unit_penerbit: string;
}

export interface KaryaStafExtraMetadata {
  jenjang: 'S1' | 'S2' | 'S3';
  universitas: string;
  unit_kerja_staf: string;
}

export interface EbookOaExtraMetadata {
  status_akses: string;
  mode_simpan: 'lokal' | 'link_only';
}

export type ExtraMetadataMap = {
  PETA: PetaExtraMetadata;
  SERI_BIG: SeriBigExtraMetadata;
  KARYA_STAF: KaryaStafExtraMetadata;
  EBOOK_OA: EbookOaExtraMetadata;
};

export type AnyExtraMetadata =
  PetaExtraMetadata | SeriBigExtraMetadata | KaryaStafExtraMetadata | EbookOaExtraMetadata;

export interface CollectionRecord {
  id: number;
  collection_type: CollectionType;
  title: string;
  author_or_creator: string | null;
  publisher: string | null;
  publish_year: number | null;
  call_number: string | null;
  ddc_code: string | null;
  subject_or_region: string | null;
  physical_desc: string | null;
  rda_content_type: string | null;
  rda_media_type: string | null;
  rda_carrier_type: string | null;
  file_path: string | null;
  file_size_bytes: number;
  external_url: string | null;
  extra_metadata: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CollectionInputPayload {
  collection_type: CollectionType;
  title: string;
  author_or_creator?: string | null;
  publisher?: string | null;
  publish_year?: number | null;
  call_number?: string | null;
  ddc_code?: string | null;
  subject_or_region?: string | null;
  physical_desc?: string | null;
  rda_content_type?: string | null;
  rda_media_type?: string | null;
  rda_carrier_type?: string | null;
  external_url?: string | null;
  source_file_path?: string | null;
  remove_attachment?: boolean;
  extra_metadata: Record<string, unknown>;
  notes?: string | null;
}

export interface CollectionListFilter {
  search?: string;
  collectionType?: CollectionType | 'ALL';
  publishYear?: number | null;
  scale?: string;
}
