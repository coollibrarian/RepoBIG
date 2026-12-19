import type { CollectionType } from './ipc';

export interface CommonAdminExtraMetadata {
  bahasa?: string;
  tanggal_inventaris?: string;
  nomor_induk?: string;
  sumber_perolehan?: string;
}

export interface PetaExtraMetadata extends CommonAdminExtraMetadata {
  skala: string;
  proyeksi: string;
  datum: string;
  koordinat: string;
  nlp: string;
  tahun_survei: string;
  bentuk_peta?: string;
  jenis_peta?: string;
  edisi_peta?: string;
  sistem_koordinat?: string;
  kode_epsg?: string;
  wilayah_cakupan?: string;
  ukuran_lembar?: string;
  nomor_rak_laci?: string;
  format_file_digital?: string;
  resolusi_dpi?: string;
  lisensi_distribusi?: string;
}

export interface SeriBigExtraMetadata extends CommonAdminExtraMetadata {
  nama_seri: string;
  volume_edisi: string;
  issn: string;
  unit_penerbit: string;
  isbn?: string;
  jenis_terbitan?: string;
  editor_atau_tim_penyusun?: string;
  nomor_seri_atau_laporan?: string;
  frekuensi_terbit?: string;
  status_ketersediaan?: string;
  lokasi_rak?: string;
  jumlah_eksemplar?: string;
  status_akses?: string;
  doi_atau_url_resmi?: string;
  abstrak_atau_ringkasan?: string;
}

export interface KaryaStafExtraMetadata extends CommonAdminExtraMetadata {
  jenjang: 'S1' | 'S2' | 'S3';
  universitas: string;
  unit_kerja_staf: string;
  nip_penulis?: string;
  program_studi?: string;
  fakultas?: string;
  jenis_karya?: string;
  pembimbing?: string;
  abstrak?: string;
  kata_kunci?: string;
  doi_atau_url_kampus?: string;
  status_akses_karya?: string;
  tanggal_akhir_embargo?: string;
}

export interface EbookOaExtraMetadata extends CommonAdminExtraMetadata {
  status_akses: string;
  mode_simpan: 'lokal' | 'link_only';
  isbn_atau_eisbn?: string;
  doi?: string;
  lisensi_oa?: string;
  platform_sumber?: string;
  format_file?: string;
  edisi?: string;
  jumlah_halaman?: string;
  tanggal_akses_terakhir?: string;
  sinopsis?: string;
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
  is_hidden?: number;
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
  page?: number;
  pageSize?: number;
  includeHidden?: boolean;
}

export interface PaginatedCollectionsResult {
  items: CollectionRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
