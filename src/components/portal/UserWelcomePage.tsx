import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  FileText,
  Search,
} from 'lucide-react';
import logoBig from '@/assets/branding/logo-big.png';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import logoPpkig from '@/assets/branding/logo-ppkig.jpg';
import { ProfileBadgeIcon2D } from '@/components/brand/FeatureIcons2D';
import { InstitutionalAccentStrip, PillarEmblem2D } from '@/components/brand/GeospatialElements2D';
import { CatalogIcon2D, PdfStudioIcon2D } from '@/components/brand/SidebarIcons2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface UserWelcomePageProps {
  displayName: string;
  records: CollectionRecord[];
  isOfflineGuest: boolean;
  isProfileIncomplete: boolean;
  onSearchSubmit: (query: string) => void;
  onOpenPillar: (type: CollectionType | 'ALL') => void;
  onOpenCatalog: () => void;
  onOpenPdfStudio: () => void;
  onOpenProfile: () => void;
}

const PILLAR_META: Array<{
  type: CollectionType;
  desc: string;
  accentBorder: string;
}> = [
  {
    type: 'PETA',
    desc: 'Peta rupabumi, tematik, dan arsip kartografi geospasial.',
    accentBorder: 'hover:border-[#0B4F9E]',
  },
  {
    type: 'SERI_BIG',
    desc: 'Laporan, prosiding, pedoman teknis, dan terbitan berkala BIG.',
    accentBorder: 'hover:border-[#1F7A3A]',
  },
  {
    type: 'KARYA_STAF',
    desc: 'Skripsi, tesis, disertasi, dan karya ilmiah pegawai BIG.',
    accentBorder: 'hover:border-[#0073A8]',
  },
  {
    type: 'EBOOK_OA',
    desc: 'Buku elektronik akses terbuka untuk referensi & pembelajaran.',
    accentBorder: 'hover:border-[#B45309]',
  },
];

/**
 * Full-page Welcome (Beranda) screen for the RepoBIG User / Reader Portal,
 * featuring personalized greeting, quick catalog search, 4-pillar shortcuts,
 * offline PDF Studio access, and recent additions.
 */
export function UserWelcomePage({
  displayName,
  records,
  isOfflineGuest,
  isProfileIncomplete,
  onSearchSubmit,
  onOpenPillar,
  onOpenCatalog,
  onOpenPdfStudio,
  onOpenProfile,
}: UserWelcomePageProps): ReactElement {
  const [heroSearch, setHeroSearch] = useState('');

  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

  const pillarCounts = useMemo(() => {
    const counts: Record<CollectionType, number> = {
      PETA: 0,
      SERI_BIG: 0,
      KARYA_STAF: 0,
      EBOOK_OA: 0,
    };
    for (const rec of records) {
      counts[rec.collection_type] += 1;
    }
    return counts;
  }, [records]);

  const recentRecords = useMemo(() => {
    return [...records]
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .slice(0, 4);
  }, [records]);

  const handleHeroSearch = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSearchSubmit(heroSearch.trim());
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <section className="overflow-hidden rounded-xl border border-[#062954] bg-[#083A75] text-[#F1F5F9]">
        <InstitutionalAccentStrip />

        <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#BFD6F2]">
              <span className="font-semibold uppercase tracking-wider text-[#F5A623]">
                Portal Pembaca RepoBIG
              </span>
              {todayLabel ? (
                <span className="inline-flex items-center gap-1.5 text-[#D8E7F8]">
                  <CalendarDays className="h-3.5 w-3.5 text-[#93C5FD]" />
                  {todayLabel}
                </span>
              ) : null}
            </div>

            <div>
              <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                Selamat Datang, {displayName}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D8E7F8]">
                Akses koleksi digital Perpustakaan <strong>Badan Informasi Geospasial</strong>: Peta
                Kartografi, Terbitan Seri BIG, Karya Ilmiah Staf, dan E-Book Open Access.
              </p>
            </div>

            {/* Hero Search Bar */}
            <form onSubmit={handleHeroSearch} className="flex max-w-xl flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Cari judul peta, buku, penulis, wilayah, atau nomor panggil..."
                  className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#F5A623] focus:outline-none focus:ring-2 focus:ring-[#F5A623]/40"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#F5A623] px-5 text-sm font-bold text-[#083A75] transition-colors hover:bg-[#E09416]"
              >
                Cari Koleksi
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Right Emblem & Stats Card */}
          <div className="flex flex-col items-center justify-center lg:col-span-4">
            <div className="w-full max-w-xs rounded-xl border border-[#17559E] bg-[#052954] p-5 text-center">
              <div className="flex items-center justify-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#E4EBF2] p-1.5">
                  <img
                    src={logoBig}
                    alt="Logo Badan Informasi Geospasial"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#E4EBF2] p-1.5">
                  <img
                    src={logoPpkig}
                    alt="Logo Pusat Pengembangan Kompetensi Informasi Geospasial"
                    className="h-full w-full object-contain mix-blend-multiply"
                  />
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#E4EBF2] p-1.5">
                  <img
                    src={logoLibBig}
                    alt="Logo Perpustakaan BIG"
                    className="h-full w-full object-contain mix-blend-multiply"
                  />
                </div>
              </div>

              <div className="mt-4 border-t border-[#17559E] pt-3">
                <div className="font-mono text-3xl font-bold text-[#F5A623]">{records.length}</div>
                <div className="mt-0.5 text-xs font-medium text-[#BFD6F2]">
                  Total Koleksi Tersedia Lokal
                </div>
              </div>

              <div className="mt-2.5 text-[11px] font-medium text-[#93C5FD]">
                Badan Informasi Geospasial
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Optional incomplete profile prompt */}
      {!isOfflineGuest && isProfileIncomplete ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-[#E6BD74] bg-[#FEF6E6] px-5 py-3.5">
          <div className="text-xs text-[#834E08] sm:text-sm">
            <strong>Biodata profil Anda belum lengkap.</strong> Lengkapi nama lengkap, unit kerja,
            dan kota domisili agar data pengunjung tercatat dengan baik.
          </div>
          <Button
            variant="primary"
            onClick={onOpenProfile}
            icon={<ProfileBadgeIcon2D className="h-4.5 w-4.5" />}
            className="h-8 text-xs"
          >
            Lengkapi Profil Saya
          </Button>
        </Card>
      ) : null}

      {/* 4 Collection Pillars */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Jelajahi 4 Pilar Koleksi BIG</h2>
            <p className="text-xs text-[#4F5D6B]">
              Pilih kategori untuk langsung menyaring daftar katalog.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenPillar('ALL')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#96B8E2] bg-[#D0E2F7] px-3 py-1.5 text-xs font-semibold text-[#0B4F9E] transition-colors hover:bg-[#BFD7F3]"
          >
            <CatalogIcon2D className="h-4 w-4 shrink-0" />
            Lihat Semua
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLAR_META.map((pillar) => (
            <button
              key={pillar.type}
              type="button"
              onClick={() => onOpenPillar(pillar.type)}
              className={`group flex cursor-pointer flex-col rounded-xl border border-[#AEBFD2] bg-white p-4 text-left shadow-2xs transition-all hover:shadow-sm ${pillar.accentBorder}`}
            >
              <div className="flex items-center justify-between gap-2">
                <PillarEmblem2D type={pillar.type} size="md" />
                <span className="rounded-lg bg-[#EFF6FF] px-2.5 py-1 font-mono text-sm font-bold text-[#0B4F9E]">
                  {pillarCounts[pillar.type]}
                </span>
              </div>
              <div className="mt-3 text-sm font-bold text-[#0F172A] group-hover:text-[#0B4F9E]">
                {COLLECTION_TYPE_LABELS[pillar.type]}
              </div>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-[#4F5D6B]">{pillar.desc}</p>
              <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B4F9E]">
                Buka koleksi <ArrowRight className="h-3 w-3" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Tools & Recent Additions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent Collections */}
        <Card className="overflow-hidden border-[#AEBFD2] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#F1F5F9] px-5 py-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Koleksi Terbaru</h3>
              <p className="text-[11px] text-[#4F5D6B]">
                Entri katalog yang baru ditambahkan ke repositori.
              </p>
            </div>
            <Button variant="outline" onClick={onOpenCatalog} className="h-8 px-3 text-xs">
              Buka Katalog
            </Button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-[#64748B]">
              Belum ada koleksi yang tersimpan di katalog lokal saat ini.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {recentRecords.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => onSearchSubmit(rec.title)}
                  className="flex w-full cursor-pointer items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                >
                  <div className="mt-0.5 shrink-0">
                    <PillarEmblem2D type={rec.collection_type} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={rec.collection_type}>
                        {COLLECTION_TYPE_LABELS[rec.collection_type]}
                      </Badge>
                      {rec.call_number ? (
                        <span className="font-mono text-[11px] font-semibold text-[#334155]">
                          {rec.call_number}
                        </span>
                      ) : null}
                      {rec.file_path ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0369A1]">
                          <FileText className="h-2.5 w-2.5" /> File Digital
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 truncate text-xs font-bold text-[#0F172A]">{rec.title}</div>
                    <div className="truncate text-[11px] text-[#64748B]">
                      {rec.author_or_creator || 'Badan Informasi Geospasial'}
                      {rec.publish_year ? ` • ${rec.publish_year}` : ''}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Feature Highlights */}
        <Card className="flex flex-col overflow-hidden border-[#AEBFD2] bg-white lg:col-span-5">
          <div className="border-b border-[#CBD5E1] bg-[#F1F5F9] px-5 py-3">
            <h3 className="text-sm font-bold text-[#0F172A]">Layanan &amp; Akses Cepat</h3>
            <p className="text-[11px] text-[#4F5D6B]">
              Fitur yang dapat Anda gunakan langsung di portal pembaca.
            </p>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-3 p-4">
            <button
              type="button"
              onClick={onOpenCatalog}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-left transition-colors hover:border-[#0B4F9E] hover:bg-[#EFF6FF]"
            >
              <CatalogIcon2D className="mt-0.5 h-7 w-7 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#0F172A]">Pencarian &amp; Viewer Lokal</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#475569]">
                  Cari koleksi berdasarkan tahun atau skala peta, lalu baca berkas PDF &amp; gambar
                  langsung tanpa aplikasi tambahan.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenPdfStudio}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-left transition-colors hover:border-[#0B4F9E] hover:bg-[#EFF6FF]"
            >
              <PdfStudioIcon2D className="mt-0.5 h-7 w-7 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#0F172A]">Studio PDF Offline</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#475569]">
                  Ubah file ke PDF, gabungkan, kompres, pisah, atur halaman, atau ekspor PDF ke
                  gambar langsung dari perangkat lokal Anda.
                </p>
              </div>
            </button>

            {!isOfflineGuest ? (
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-left transition-colors hover:border-[#0B4F9E] hover:bg-[#EFF6FF]"
              >
                <ProfileBadgeIcon2D className="mt-0.5 h-7 w-7 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#0F172A]">Profil &amp; Keamanan Akun</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#475569]">
                    Perbarui foto profil, data instansi, riwayat pendidikan, serta kelola kata sandi
                    akun Anda.
                  </p>
                </div>
              </button>
            ) : null}
          </div>
        </Card>
      </div>

      {/* Subtle Institutional Footer */}
      <footer className="pb-2 text-center text-[11px] text-[#4F5D6B]">
        <strong>Badan Informasi Geospasial</strong> | Pusat Pengembangan Kompetensi Informasi
        Geospasial | Perpustakaan BIG
      </footer>
    </div>
  );
}
