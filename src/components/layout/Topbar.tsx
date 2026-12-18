import { Eye, Lock, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ReactElement } from 'react';

export interface TopbarProps {
  title: string;
  quickSearch: string;
  isReadOnly: boolean;
  onQuickSearchChange: (value: string) => void;
  onQuickSearchSubmit: () => void;
  onToggleReadOnly: () => void;
}

/**
 * 56px top application bar with active page title, quick search, and Read-Only toggle.
 */
export function Topbar({
  title,
  quickSearch,
  isReadOnly,
  onQuickSearchChange,
  onQuickSearchSubmit,
  onToggleReadOnly,
}: TopbarProps): ReactElement {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-6">
      <h1 className="text-lg font-semibold text-[#0F172A]">{title}</h1>

      <div className="flex items-center gap-3">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onQuickSearchSubmit();
          }}
          className="relative w-72"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={quickSearch}
            onChange={(event) => onQuickSearchChange(event.target.value)}
            placeholder="Cari judul, NLP, wilayah..."
            className="h-9 w-full rounded-md border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
          />
        </form>

        <Button
          variant={isReadOnly ? 'secondary' : 'outline'}
          onClick={onToggleReadOnly}
          icon={isReadOnly ? <Lock className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          title="Alihkan antara Mode Admin dan Mode Baca (Read-Only)"
        >
          {isReadOnly ? 'Mode Baca Aktif' : 'Mode Baca'}
        </Button>
      </div>
    </header>
  );
}
