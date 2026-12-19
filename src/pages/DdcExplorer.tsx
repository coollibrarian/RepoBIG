import { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCcw,
  Search,
} from 'lucide-react';
import rawDdcData from '@/data/ddcData.json';
import { DdcIcon2D } from '@/components/brand/SidebarIcons2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

interface DdcEntry {
  /** DDC class code (e.g. "912.598") */
  c: string;
  /** Class title (Indonesian / bilingual) */
  t: string;
  /** Main class group folder (e.g. "900-999") */
  g: string;
  /** Sub-range / PDF group (e.g. "912.598" or "910-919") */
  s: string;
  /** Optional scope note */
  n?: string;
}

const DDC_ENTRIES = rawDdcData as DdcEntry[];
const PAGE_SIZE = 50;

const MAIN_CLASS_META: Array<{ id: string; label: string; shortLabel: string }> = [
  { id: '000-099', label: 'Karya Umum & Komputer', shortLabel: 'Karya Umum' },
  { id: '100-199', label: 'Filsafat & Psikologi', shortLabel: 'Filsafat' },
  { id: '200-299', label: 'Agama', shortLabel: 'Agama' },
  { id: '300-399', label: 'Ilmu Sosial', shortLabel: 'Ilmu Sosial' },
  { id: '400-499', label: 'Bahasa', shortLabel: 'Bahasa' },
  { id: '500-599', label: 'Sains & Matematika', shortLabel: 'Sains' },
  { id: '600-699', label: 'Teknologi & Terapan', shortLabel: 'Teknologi' },
  { id: '700-799', label: 'Kesenian & Rekreasi', shortLabel: 'Kesenian' },
  { id: '800-899', label: 'Kesusastraan', shortLabel: 'Sastra' },
  { id: '900-999', label: 'Sejarah, Geografi & Peta', shortLabel: 'Geografi & Sejarah' },
];

/**
 * Interactive offline explorer for the full extracted DDC classification dataset (14,943 classes),
 * supporting main class browsing, sub-range filtering, instant search, pagination, and one-click copy.
 */
export function DdcExplorer(): ReactElement {
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedSubgroup, setSelectedSubgroup] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of DDC_ENTRIES) {
      counts[entry.g] = (counts[entry.g] ?? 0) + 1;
    }
    return counts;
  }, []);

  const availableSubgroups = useMemo(() => {
    const set = new Set<string>();
    for (const entry of DDC_ENTRIES) {
      if (selectedGroup === 'ALL' || entry.g === selectedGroup) {
        set.add(entry.s);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [selectedGroup]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DDC_ENTRIES.filter((entry) => {
      if (selectedGroup !== 'ALL' && entry.g !== selectedGroup) {
        return false;
      }
      if (selectedSubgroup !== 'ALL' && entry.s !== selectedSubgroup) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        entry.c.toLowerCase().includes(q) ||
        entry.t.toLowerCase().includes(q) ||
        (entry.n ? entry.n.toLowerCase().includes(q) : false)
      );
    });
  }, [selectedGroup, selectedSubgroup, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedEntries = useMemo(
    () => filteredEntries.slice(pageStart, pageStart + PAGE_SIZE),
    [filteredEntries, pageStart]
  );

  const handleSelectGroup = (groupId: string): void => {
    setSelectedGroup(groupId);
    setSelectedSubgroup('ALL');
    setCurrentPage(1);
  };

  const handleResetFilters = (): void => {
    setSelectedGroup('ALL');
    setSelectedSubgroup('ALL');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleCopyCode = async (code: string): Promise<void> => {
    let copied = false;

    // 1. Electron native clipboard IPC (most reliable on desktop)
    if (window.repoig?.system?.copyText) {
      try {
        const res = await window.repoig.system.copyText(code);
        copied = res.success;
      } catch {
        copied = false;
      }
    }

    // 2. Web Clipboard API fallback
    if (!copied && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(code);
        copied = true;
      } catch {
        copied = false;
      }
    }

    // 3. Legacy execCommand fallback
    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = code;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.top = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedCode(code);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCode(null);
        copyTimerRef.current = null;
      }, 2400);
    }
  };

  const hasActiveFilter =
    selectedGroup !== 'ALL' || selectedSubgroup !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2.5 text-2xl font-bold text-[#1E1E1E]">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#083A75] p-1.5">
              <DdcIcon2D className="h-5 w-5" />
            </span>
            Klasifikasi DDC (Dewey Decimal Classification)
          </h2>
          <p className="mt-1 text-sm text-[#3B4754]">
            Direktori offline lengkap{' '}
            <strong className="text-[#0B4F9E]">
              {DDC_ENTRIES.length.toLocaleString('id-ID')} kelas DDC
            </strong>{' '}
            dari 000–999 termasuk perluasan wilayah Indonesia (499.221, 899.221, 912.598, 915.98,
            959.8).
          </p>
        </div>

        <Badge tone="PETA" className="shrink-0 whitespace-nowrap">
          Total: {filteredEntries.length.toLocaleString('id-ID')} /{' '}
          {DDC_ENTRIES.length.toLocaleString('id-ID')} kelas
        </Badge>
      </div>

      {/* Main Class Selector Grid (000-999) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => handleSelectGroup('ALL')}
          className={cn(
            'cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors',
            selectedGroup === 'ALL'
              ? 'border-[#0B4F9E] bg-[#0B4F9E] text-[#F1F5F9]'
              : 'border-[#AEBFD2] bg-[#E4EBF2] text-[#1E1E1E] hover:border-[#0B4F9E]/60 hover:bg-[#DAE4F0]'
          )}
        >
          <div className="font-mono text-xs font-bold">000–999</div>
          <div className="truncate text-[11px] font-medium opacity-90">Semua Kelas</div>
          <div className="mt-0.5 text-[11px] font-semibold opacity-80">
            {DDC_ENTRIES.length.toLocaleString('id-ID')} entri
          </div>
        </button>

        {MAIN_CLASS_META.map((item) => {
          const isActive = selectedGroup === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectGroup(item.id)}
              title={item.label}
              className={cn(
                'cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors',
                isActive
                  ? 'border-[#0B4F9E] bg-[#0B4F9E] text-[#F1F5F9]'
                  : 'border-[#AEBFD2] bg-[#E4EBF2] text-[#1E1E1E] hover:border-[#0B4F9E]/60 hover:bg-[#DAE4F0]'
              )}
            >
              <div className="font-mono text-xs font-bold">{item.id}</div>
              <div className="truncate text-[11px] font-medium opacity-90">{item.shortLabel}</div>
              <div className="mt-0.5 text-[11px] font-semibold opacity-80">
                {(groupCounts[item.id] ?? 0).toLocaleString('id-ID')} entri
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Sub-range Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari kode DDC, judul, atau catatan (contoh: 912.598, peta, geodesi, kartografi)..."
              className={cn(INPUT_CLASS_NAME, 'pl-9')}
            />
          </div>

          <select
            value={selectedSubgroup}
            onChange={(event) => {
              setSelectedSubgroup(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter sub-kelas DDC"
            className={cn(INPUT_CLASS_NAME, 'md:w-52')}
          >
            <option value="ALL">Semua Sub-Kelas ({availableSubgroups.length})</option>
            {availableSubgroups.map((sg) => (
              <option key={sg} value={sg}>
                Kelas {sg}
              </option>
            ))}
          </select>

          {hasActiveFilter ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              icon={<RotateCcw className="h-4 w-4" />}
            >
              Reset
            </Button>
          ) : null}
        </div>
      </Card>

      {/* DDC Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#AEBFD2] bg-[#D8E2EC] text-xs font-bold uppercase tracking-wide text-[#334155]">
                <th className="w-36 px-4 py-3">Kode DDC</th>
                <th className="px-4 py-3">Nama Kelas &amp; Keterangan</th>
                <th className="w-32 px-4 py-3">Sub-Kelas</th>
                <th className="w-28 px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5D2E0]">
              {pagedEntries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-[#4F5D6B]">
                    Tidak ada kelas DDC yang sesuai dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                pagedEntries.map((entry, idx) => {
                  const rowKey = `${entry.c}-${entry.s}-${idx}`;
                  const isExpanded = expandedKey === rowKey;
                  const isCopied = copiedCode === entry.c;
                  const hasLongNote = Boolean(entry.n && entry.n.length > 160);
                  return (
                    <tr
                      key={rowKey}
                      className="align-top transition-colors hover:bg-[#DAE4F0]/60"
                    >
                      <td className="px-4 py-3">
                        <span className="inline-block rounded border border-[#96B8E2] bg-[#D0E2F7] px-2 py-0.5 font-mono text-xs font-bold text-[#0B4F9E]">
                          {entry.c}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#1E1E1E]">{entry.t}</div>
                        {entry.n ? (
                          <div className="mt-1 text-xs leading-relaxed text-[#4F5D6B]">
                            {isExpanded || !hasLongNote ? entry.n : `${entry.n.slice(0, 160)}...`}
                            {hasLongNote ? (
                              <button
                                type="button"
                                onClick={() => setExpandedKey(isExpanded ? null : rowKey)}
                                className="ml-1.5 cursor-pointer font-semibold text-[#0B4F9E] hover:underline"
                              >
                                {isExpanded ? 'Ringkas' : 'Selengkapnya'}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-[#4F5D6B]">{entry.s}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(entry.c)}
                          title={`Salin kode DDC ${entry.c}`}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors',
                            isCopied
                              ? 'border-[#9ED0AC] bg-[#DCEFE2] text-[#1A6B33]'
                              : 'border-[#9FB0C4] bg-[#EBF0F6] text-[#334155] hover:border-[#0B4F9E] hover:text-[#0B4F9E]'
                          )}
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Salin
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#AEBFD2] bg-[#D8E2EC] px-4 py-3 text-xs text-[#334155]">
          <span>
            Menampilkan{' '}
            <strong>
              {filteredEntries.length === 0 ? 0 : pageStart + 1}–
              {Math.min(pageStart + PAGE_SIZE, filteredEntries.length)}
            </strong>{' '}
            dari <strong>{filteredEntries.length.toLocaleString('id-ID')}</strong> kelas DDC
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              icon={<ChevronLeft className="h-3.5 w-3.5" />}
              className="h-8 px-2.5 text-xs"
            >
              Sebelumnya
            </Button>
            <span className="min-w-[84px] text-center font-mono font-semibold text-[#1E1E1E]">
              {safePage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="h-8 px-2.5 text-xs"
            >
              Berikutnya
              <ChevronRight className="ml-1 inline h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {copiedCode ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-[#9ED0AC] bg-[#ECF7EF] px-4 py-2.5 text-sm font-semibold text-[#1A6B33] shadow-lg"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>
            Kode DDC <span className="font-mono font-bold">{copiedCode}</span> berhasil disalin!
          </span>
        </div>
      ) : null}
    </div>
  );
}
