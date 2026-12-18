import {
  BookOpen,
  FilePlus2,
  LayoutDashboard,
  Lock,
  QrCode,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import type { ReactElement, ReactNode } from 'react';

export type NavPageId = 'dashboard' | 'catalog' | 'create' | 'labels' | 'settings';

export interface SidebarProps {
  activePage: NavPageId;
  isReadOnly: boolean;
  onNavigate: (page: NavPageId) => void;
}

interface NavItem {
  id: NavPageId;
  label: string;
  icon: ReactNode;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    id: 'catalog',
    label: 'Katalog Koleksi',
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    id: 'create',
    label: 'Tambah Koleksi',
    icon: <FilePlus2 className="h-4 w-4" />,
    adminOnly: true,
  },
  {
    id: 'labels',
    label: 'Label Studio',
    icon: <QrCode className="h-4 w-4" />,
  },
  {
    id: 'settings',
    label: 'Pengaturan',
    icon: <Settings className="h-4 w-4" />,
    adminOnly: true,
  },
];

/**
 * Fixed 240px institutional left sidebar navigation.
 */
export function Sidebar({ activePage, isReadOnly, onNavigate }: SidebarProps): ReactElement {
  const visibleItems = NAV_ITEMS.filter((item) => !(isReadOnly && item.adminOnly));

  return (
    <aside className="flex h-screen w-[240px] shrink-0 flex-col border-r border-[#E2E8F0] bg-white">
      <div className="flex h-14 items-center border-b border-[#E2E8F0] px-5">
        <div>
          <div className="text-base font-semibold tracking-tight text-[#1E3A8A]">RepoIG</div>
          <div className="text-xs font-medium text-[#64748B]">PKIG BIG</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Navigasi Utama">
        {visibleItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              )}
            >
              <span className="shrink-0">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#E2E8F0] p-4">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium',
            isReadOnly ? 'bg-[#FFFBEB] text-[#B45309]' : 'bg-[#F0FDF4] text-[#15803D]'
          )}
        >
          {isReadOnly ? (
            <Lock className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldCheck className="h-4 w-4 shrink-0" />
          )}
          <div>
            <div className="font-semibold">
              {isReadOnly ? 'Mode Baca (Read-Only)' : 'Mode Admin'}
            </div>
            <div className="text-[11px] opacity-85">
              {isReadOnly ? 'Akses lihat & cari saja' : 'Akses katalog penuh'}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
