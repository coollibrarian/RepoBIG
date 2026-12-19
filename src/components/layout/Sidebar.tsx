import { useEffect, useState } from 'react';
import { ChevronRight, Database, KeyRound, ShieldCheck } from 'lucide-react';
import logoBig from '@/assets/branding/logo-big.png';
import { InstitutionalAccentStrip } from '@/components/brand/GeospatialElements2D';
import {
  AddCollectionIcon2D,
  AuditIcon2D,
  CatalogIcon2D,
  DashboardIcon2D,
  DdcIcon2D,
  LabelQrIcon2D,
  PdfStudioIcon2D,
  SettingsIcon2D,
  UsersIcon2D,
} from '@/components/brand/SidebarIcons2D';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

export type NavPageId =
  | 'dashboard'
  | 'catalog'
  | 'create'
  | 'ddc'
  | 'labels'
  | 'pdf_studio'
  | 'users'
  | 'reset_requests'
  | 'security_sessions'
  | 'audit'
  | 'maintenance'
  | 'settings'
  | 'profile';

export interface SidebarProps {
  activePage: NavPageId;
  isReadOnly: boolean;
  isSuperAdmin?: boolean;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  userId?: string;
  userName?: string;
  userEmail?: string;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNavigate: (page: NavPageId) => void;
}

interface NavItem {
  id: NavPageId;
  label: string;
  renderIcon: (active: boolean) => ReactElement;
  adminOnly?: boolean;
  superAdminOnly?: boolean;
  group: 'main' | 'tools' | 'system';
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Ringkasan',
    renderIcon: (active) => <DashboardIcon2D active={active} />,
    group: 'main',
  },
  {
    id: 'catalog',
    label: 'Katalog Koleksi',
    renderIcon: (active) => <CatalogIcon2D active={active} />,
    group: 'main',
  },
  {
    id: 'create',
    label: 'Tambah Koleksi',
    renderIcon: (active) => <AddCollectionIcon2D active={active} />,
    adminOnly: true,
    group: 'main',
  },
  {
    id: 'ddc',
    label: 'Klasifikasi DDC',
    renderIcon: (active) => <DdcIcon2D active={active} />,
    group: 'tools',
  },
  {
    id: 'labels',
    label: 'Studio Label & QR',
    renderIcon: (active) => <LabelQrIcon2D active={active} />,
    adminOnly: true,
    group: 'tools',
  },
  {
    id: 'pdf_studio',
    label: 'Studio PDF',
    renderIcon: (active) => <PdfStudioIcon2D active={active} />,
    adminOnly: true,
    group: 'tools',
  },
  {
    id: 'users',
    label: 'Kelola Pengguna',
    renderIcon: (active) => <UsersIcon2D active={active} />,
    adminOnly: true,
    group: 'system',
  },
  {
    id: 'reset_requests',
    label: 'Permintaan Reset',
    renderIcon: (active) => (
      <KeyRound className={cn('h-4 w-4', active ? 'text-[#FFFFFF]' : 'text-[#93C5FD]')} />
    ),
    superAdminOnly: true,
    group: 'system',
  },
  {
    id: 'security_sessions',
    label: 'Keamanan & Sesi',
    renderIcon: (active) => (
      <ShieldCheck className={cn('h-4 w-4', active ? 'text-[#FFFFFF]' : 'text-[#93C5FD]')} />
    ),
    superAdminOnly: true,
    group: 'system',
  },
  {
    id: 'audit',
    label: 'Catatan Aktivitas',
    renderIcon: (active) => <AuditIcon2D active={active} />,
    superAdminOnly: true,
    group: 'system',
  },
  {
    id: 'maintenance',
    label: 'Pemeliharaan Sistem',
    renderIcon: (active) => (
      <Database className={cn('h-4 w-4', active ? 'text-[#FFFFFF]' : 'text-[#93C5FD]')} />
    ),
    superAdminOnly: true,
    group: 'system',
  },
  {
    id: 'settings',
    label: 'Pengaturan & Backup',
    renderIcon: (active) => <SettingsIcon2D active={active} />,
    adminOnly: true,
    group: 'system',
  },
];

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'AD').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

/**
 * Deep institutional BIG blue sidebar with logo-click collapse/expand toggle
 * (without hamburger icon buttons), responsive mobile drawer, and bottom Profile card.
 */
export function Sidebar({
  activePage,
  isReadOnly,
  isSuperAdmin = false,
  isCollapsed,
  isMobileOpen,
  userId,
  userName,
  userEmail,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
}: SidebarProps): ReactElement {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !window.repoig?.profile?.getPhoto) {
      setPhotoUrl(null);
      return;
    }
    let isCancelled = false;
    void window.repoig.profile.getPhoto(userId).then((res) => {
      if (!isCancelled && res.success) {
        setPhotoUrl(res.data?.dataUrl ?? null);
      }
    });

    const handlePhotoUpdated = (event: Event): void => {
      const custom = event as CustomEvent<{ userId?: string; dataUrl?: string | null }>;
      if (custom.detail?.userId === userId) {
        setPhotoUrl(custom.detail.dataUrl ?? null);
      }
    };
    window.addEventListener('repobig:profile-photo-updated', handlePhotoUpdated);

    return () => {
      isCancelled = true;
      window.removeEventListener('repobig:profile-photo-updated', handlePhotoUpdated);
    };
  }, [userId]);

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (isReadOnly && (item.adminOnly || item.superAdminOnly)) {
      return false;
    }
    if (item.superAdminOnly && !isSuperAdmin) {
      return false;
    }
    return true;
  });
  const mainItems = visibleItems.filter((item) => item.group === 'main');
  const toolItems = visibleItems.filter((item) => item.group === 'tools');
  const systemItems = visibleItems.filter((item) => item.group === 'system');

  const handleSelectPage = (page: NavPageId): void => {
    onNavigate(page);
    onCloseMobile();
  };

  const handleLogoClick = (): void => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      onCloseMobile();
    } else {
      onToggleCollapse();
    }
  };

  return (
    <>
      {isMobileOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex h-screen shrink-0 flex-col border-r border-[#062954] bg-[#083A75] text-[#F1F5F9] transition-all duration-200 ease-out md:static',
          isCollapsed ? 'md:w-[78px]' : 'md:w-[256px]',
          isMobileOpen ? 'w-[256px] translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <InstitutionalAccentStrip />

        {/* Sidebar Header: Clicking the logo toggles sidebar open/closed */}
        <div className="border-b border-[#144C91] px-3.5 py-4">
          <button
            type="button"
            onClick={handleLogoClick}
            className={cn(
              'flex w-full cursor-pointer items-center rounded-xl transition-colors hover:bg-[#0B4994]/60',
              isCollapsed ? 'justify-center p-1' : 'gap-3 p-1 text-left'
            )}
            title={isCollapsed ? 'Klik logo untuk membuka sidebar' : 'Klik logo untuk menutup sidebar'}
            aria-label={isCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
          >
            <div
              className={cn(
                'flex shrink-0 items-center justify-center rounded-xl border border-[#3884D8]/40 bg-[#E4EBF2] p-1.5 shadow-xs transition-all duration-200',
                isCollapsed ? 'h-11 w-11' : 'h-14 w-14'
              )}
            >
              <img
                src={logoBig}
                alt="Logo Badan Informasi Geospasial"
                className="h-full w-full object-contain"
              />
            </div>

            {!isCollapsed ? (
              <div className="min-w-0">
                <div className="text-lg font-bold leading-tight tracking-tight text-[#F1F5F9]">
                  Repo<span className="text-[#F5A623]">BIG</span>
                </div>
                <div className="text-[11px] font-medium leading-tight text-[#BFD6F2]">
                  Sistem Manajemen Repositori BIG
                </div>
              </div>
            ) : null}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="no-scrollbar flex-1 space-y-1.5 overflow-y-auto p-3" aria-label="Navigasi Utama">
          {!isCollapsed ? (
            <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[#8EC5F8]">
              Menu Utama
            </div>
          ) : null}
          {mainItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  'flex w-full cursor-pointer items-center rounded-xl py-2.5 text-sm transition-colors duration-150',
                  isCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5 text-left',
                  isActive
                    ? 'border border-[#3884D8]/60 bg-[#0F5CB8] font-semibold text-[#F8FAFC] shadow-xs'
                    : 'border border-transparent font-medium text-[#C9DCF2] hover:bg-[#0B4994] hover:text-[#F8FAFC]'
                )}
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                  {item.renderIcon(isActive)}
                </span>
                {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
              </button>
            );
          })}

          {toolItems.length > 0 ? (
            <div className="my-2 border-t border-[#144C91] pt-2">
              {!isCollapsed ? (
                <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[#8EC5F8]">
                  Alat Pustakawan
                </div>
              ) : null}
              <div className="space-y-1.5">
                {toolItems.map((item) => {
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPage(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      className={cn(
                        'flex w-full cursor-pointer items-center rounded-xl py-2.5 text-sm transition-colors duration-150',
                        isCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5 text-left',
                        isActive
                          ? 'border border-[#3884D8]/60 bg-[#0F5CB8] font-semibold text-[#F8FAFC] shadow-xs'
                          : 'border border-transparent font-medium text-[#C9DCF2] hover:bg-[#0B4994] hover:text-[#F8FAFC]'
                      )}
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                        {item.renderIcon(isActive)}
                      </span>
                      {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {systemItems.length > 0 ? (
            <div className="my-2 border-t border-[#144C91] pt-2">
              {!isCollapsed ? (
                <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[#8EC5F8]">
                  Administrasi Sistem
                </div>
              ) : null}
              <div className="space-y-1.5">
                {systemItems.map((item) => {
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPage(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      className={cn(
                        'flex w-full cursor-pointer items-center rounded-xl py-2.5 text-sm transition-colors duration-150',
                        isCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5 text-left',
                        isActive
                          ? 'border border-[#3884D8]/60 bg-[#0F5CB8] font-semibold text-[#F8FAFC] shadow-xs'
                          : 'border border-transparent font-medium text-[#C9DCF2] hover:bg-[#0B4994] hover:text-[#F8FAFC]'
                      )}
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                        {item.renderIcon(isActive)}
                      </span>
                      {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </nav>

        {/* Bottom Profile Card */}
        <div className="border-t border-[#144C91] p-3">
          <button
            type="button"
            onClick={() => handleSelectPage('profile')}
            title="Buka Menu Profil Saya"
            className={cn(
              'flex w-full cursor-pointer items-center rounded-xl border transition-colors',
              isCollapsed ? 'justify-center p-2' : 'gap-2.5 px-3 py-2.5 text-left',
              activePage === 'profile'
                ? 'border-[#F5A623]/70 bg-[#0F5CB8]'
                : 'border-[#17559E] bg-[#052954] hover:bg-[#0B4994]'
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#3884D8]/70 bg-[#0B4F9E] text-xs font-bold text-[#F5A623]">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={userName || userEmail || 'Foto profil'}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(userName, userEmail)
              )}
            </div>

            {!isCollapsed ? (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[#F1F5F9]">
                    {userName || 'Admin Perpustakaan'}
                  </div>
                  <div className="truncate text-[11px] text-[#BFD6F2]">
                    {userEmail || (isReadOnly ? 'Mode Baca' : 'Profil & Biodata')}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#8EC5F8]" />
              </>
            ) : null}
          </button>
        </div>
      </aside>
    </>
  );
}
