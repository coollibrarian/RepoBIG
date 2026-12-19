import { useMemo, useState } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import rawDdcData from '@/data/ddcData.json';
import { Button } from '@/components/ui/Button';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import type { ReactElement } from 'react';

interface DdcEntry {
  c: string;
  t: string;
  g: string;
  s: string;
  n?: string;
}

const DDC_ENTRIES = rawDdcData as DdcEntry[];
const PAGE_SIZE = 20;

const MAIN_CLASS_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'ALL', label: 'Semua Kelas (000–999)' },
  { id: '000-099', label: '000–099 Karya Umum & Komputer' },
  { id: '100-199', label: '100–199 Filsafat & Psikologi' },
  { id: '200-299', label: '200–299 Agama' },
  { id: '300-399', label: '300–399 Ilmu Sosial' },
  { id: '400-499', label: '400–499 Bahasa' },
  { id: '500-599', label: '500–599 Sains & Matematika' },
  { id: '600-699', label: '600–699 Teknologi & Ilmu Terapan' },
  { id: '700-799', label: '700–799 Kesenian & Olahraga' },
  { id: '800-899', label: '800–899 Kesusastraan' },
  { id: '900-999', label: '900–999 Geografi & Sejarah' },
];

export interface DdcPickerModalProps {
  isOpen: boolean;
  currentCode?: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

/**
 * Reusable inline modal picker allowing librarians to search and pick a DDC code
 * directly from the catalog metadata form without leaving the page.
 */
export function DdcPickerModal({
  isOpen,
  currentCode = '',
  onSelect,
  onClose,
}: DdcPickerModalProps): ReactElement | null {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DDC_ENTRIES.filter((entry) => {
      if (selectedGroup !== 'ALL' && entry.g !== selectedGroup) {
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
  }, [searchQuery, selectedGroup]);

  if (!isOpen) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedEntries = filteredEntries.slice(pageStart, pageStart + PAGE_SIZE);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ddc-picker-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#AEBFD2] px-5 py-3.5">
          <div className="flex items-center gap-2 text-[#0B4F9E]">
            <BookOpen className="h-4.5 w-4.5" />
            <h3 id="ddc-picker-title" className="text-base font-bold text-[#1E1E1E]">
              Pilih Kode Klasifikasi DDC
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5 border-b border-[#AEBFD2] bg-[#D8E2EC] p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari kode (mis. 912.598) atau subjek (mis. Peta, Geodesi)..."
              className={`${INPUT_CLASS_NAME} pl-9`}
            />
          </div>
          <select
            value={selectedGroup}
            onChange={(event) => {
              setSelectedGroup(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter kelas utama DDC"
            className={`${INPUT_CLASS_NAME} sm:w-64`}
          >
            {MAIN_CLASS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 border-b border-[#AEBFD2] bg-[#D8E2EC] text-xs font-bold uppercase tracking-wide text-[#334155]">
              <tr>
                <th className="w-32 px-4 py-2.5">Kode</th>
                <th className="px-4 py-2.5">Nama Kelas</th>
                <th className="w-24 px-4 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5D2E0]">
              {pagedEntries.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-[#4F5D6B]">
                    Tidak ada kelas DDC yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                pagedEntries.map((entry, idx) => {
                  const isCurrent = currentCode.trim() === entry.c;
                  return (
                    <tr key={`${entry.c}-${idx}`} className="hover:bg-[#DAE4F0]">
                      <td className="px-4 py-2.5">
                        <span className="inline-block rounded border border-[#96B8E2] bg-[#D0E2F7] px-2 py-0.5 font-mono text-xs font-bold text-[#0B4F9E]">
                          {entry.c}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#1E1E1E]">
                        <div className="font-semibold">{entry.t}</div>
                        {entry.n ? (
                          <div className="mt-0.5 line-clamp-2 text-[11px] text-[#4F5D6B]">
                            {entry.n}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          type="button"
                          variant={isCurrent ? 'secondary' : 'primary'}
                          onClick={() => {
                            onSelect(entry.c);
                            onClose();
                          }}
                          icon={isCurrent ? <Check className="h-3.5 w-3.5" /> : undefined}
                          className="h-8 px-3 text-xs"
                        >
                          {isCurrent ? 'Dipilih' : 'Pilih'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#AEBFD2] bg-[#D8E2EC] px-4 py-2.5 text-xs text-[#334155]">
          <span>
            {filteredEntries.length.toLocaleString('id-ID')} kelas ditemukan
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              icon={<ChevronLeft className="h-3.5 w-3.5" />}
              className="h-7.5 px-2 text-xs"
            >
              Prev
            </Button>
            <span className="font-semibold">
              {safePage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              icon={<ChevronRight className="h-3.5 w-3.5" />}
              className="h-7.5 px-2 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
