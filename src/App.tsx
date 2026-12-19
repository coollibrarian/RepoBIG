import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal';
import { LoginTransitionScreen } from '@/components/brand/LoginTransitionScreen';
import { ScrollJumpButtons } from '@/components/layout/ScrollJumpButtons';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { WindowControlsPopup } from '@/components/layout/WindowControlsPopup';
import { useAuth } from '@/contexts/AuthContext';
import { CatalogForm } from '@/pages/CatalogForm';
import { CatalogList } from '@/pages/CatalogList';
import { Dashboard } from '@/pages/Dashboard';
import { LoginPage } from '@/pages/LoginPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { UserPortal } from '@/pages/UserPortal';
import { listAllProfiles } from '@/services/authService';
import type { ReactElement } from 'react';
import type { NavPageId } from '@/components/layout/Sidebar';
import type { CatalogFormMode } from '@/pages/CatalogForm';
import type { UserProfile } from '@/types/auth';
import type { CollectionListFilter, CollectionRecord } from '@/types/collection';
import type { StorageStats } from '@/types/ipc';

const DdcExplorer = lazy(() =>
  import('@/pages/DdcExplorer').then((m) => ({ default: m.DdcExplorer }))
);
const LabelStudio = lazy(() =>
  import('@/pages/LabelStudio').then((m) => ({ default: m.LabelStudio }))
);
const PdfStudio = lazy(() =>
  import('@/pages/PdfStudio').then((m) => ({ default: m.PdfStudio }))
);
const Settings = lazy(() =>
  import('@/pages/Settings').then((m) => ({ default: m.Settings }))
);
const UserManagement = lazy(() =>
  import('@/pages/UserManagement').then((m) => ({ default: m.UserManagement }))
);
const AuditLogPage = lazy(() =>
  import('@/pages/AuditLogPage').then((m) => ({ default: m.AuditLogPage }))
);
const ResetRequestsPage = lazy(() =>
  import('@/pages/ResetRequestsPage').then((m) => ({ default: m.ResetRequestsPage }))
);
const SecuritySessionsPage = lazy(() =>
  import('@/pages/SecuritySessionsPage').then((m) => ({ default: m.SecuritySessionsPage }))
);
const SystemMaintenancePage = lazy(() =>
  import('@/pages/SystemMaintenancePage').then((m) => ({ default: m.SystemMaintenancePage }))
);

const PAGE_TITLES: Record<NavPageId, string> = {
  dashboard: 'Ringkasan Repositori',
  catalog: 'Katalog Koleksi',
  create: 'Tambah Koleksi',
  ddc: 'Klasifikasi DDC',
  labels: 'Studio Label & QR',
  pdf_studio: 'Studio PDF Offline',
  users: 'Kelola Pengguna',
  reset_requests: 'Permintaan Reset Sandi',
  security_sessions: 'Keamanan & Sesi Aktif',
  audit: 'Catatan Aktivitas',
  maintenance: 'Pemeliharaan Sistem',
  settings: 'Pengaturan & Backup',
  profile: 'Profil Saya',
};

/**
 * Root application shell managing authentication, post-login transition animation,
 * responsive collapsible Admin sidebar, User Portal, and local SQLite state.
 */
export function App(): ReactElement {
  const {
    status,
    profile,
    effectiveRole,
    isOnline,
    isSupabaseReady,
    justAuthenticated,
    isPasswordRecovery,
    clearJustAuthenticated,
    signOut,
  } = useAuth();

  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const [isPreviewingUserView, setIsPreviewingUserView] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  const [catalogFilter, setCatalogFilter] = useState<CollectionListFilter>({
    search: '',
    collectionType: 'ALL',
    publishYear: null,
    scale: '',
    page: 1,
    pageSize: 25,
  });

  const [stats, setStats] = useState<StorageStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [records, setRecords] = useState<CollectionRecord[]>([]);
  const [totalRecordsCount, setTotalRecordsCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [allRecords, setAllRecords] = useState<CollectionRecord[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);

  const [formMode, setFormMode] = useState<CatalogFormMode>('create');
  const [selectedRecord, setSelectedRecord] = useState<CollectionRecord | null>(null);

  const isAdmin = effectiveRole === 'admin' || effectiveRole === 'super_admin';
  const isSuperAdmin = effectiveRole === 'super_admin';

  const loadStorageStats = useCallback(async (): Promise<void> => {
    setIsLoadingStats(true);
    setStatsError(null);
    try {
      const response = await window.repoig.storage.getStats();
      if (response.success && response.data) {
        setStats(response.data);
      } else {
        setStatsError(response.message || 'Gagal memuat statistik penyimpanan.');
      }
    } catch (error) {
      setStatsError(
        error instanceof Error ? error.message : 'Tidak dapat terhubung ke layanan penyimpanan.'
      );
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  const canSeeHidden = isAdmin && !isPreviewingUserView;

  const loadCollections = useCallback(
    async (filter: CollectionListFilter): Promise<void> => {
      setIsLoadingRecords(true);
      setRecordsError(null);
      try {
        const response = await window.repoig.collections.listPaged({
          ...filter,
          page: filter.page ?? 1,
          pageSize: filter.pageSize ?? 25,
          includeHidden: canSeeHidden,
        });
        if (response.success && response.data) {
          setRecords(response.data.items);
          setTotalRecordsCount(response.data.totalCount);
          setCurrentPage(response.data.page);
          setPageSize(response.data.pageSize);
          setTotalPages(response.data.totalPages);
        } else {
          setRecordsError(response.message || 'Gagal memuat daftar koleksi.');
        }
      } catch (error) {
        setRecordsError(
          error instanceof Error ? error.message : 'Tidak dapat memuat daftar koleksi.'
        );
      } finally {
        setIsLoadingRecords(false);
      }
    },
    [canSeeHidden]
  );

  const loadAllCollections = useCallback(async (): Promise<void> => {
    try {
      // Cap secondary dashboard preview query at 200 latest items to prevent OOM at 100K scale
      const response = await window.repoig.collections.list({
        page: 1,
        pageSize: 200,
        includeHidden: canSeeHidden,
      });
      if (response.success && response.data) {
        setAllRecords(response.data);
      }
    } catch {
      // Ignore secondary dashboard list failure; stats error handles surface reporting
    }
  }, [canSeeHidden]);

  const loadAllUsers = useCallback(async (): Promise<void> => {
    if (!isSupabaseReady || !isOnline) {
      if (profile) {
        setAllUsers([profile]);
      }
      return;
    }
    setIsLoadingUsers(true);
    try {
      const res = await listAllProfiles();
      if (res.success && res.data && res.data.length > 0) {
        setAllUsers(res.data);
      } else if (profile) {
        setAllUsers([profile]);
      }
    } finally {
      setIsLoadingUsers(false);
    }
  }, [isOnline, isSupabaseReady, profile]);

  useEffect(() => {
    if (status === 'authenticated' || status === 'offline_readonly') {
      void loadCollections(catalogFilter);
      void loadAllCollections();
    }
  }, [catalogFilter, loadAllCollections, loadCollections, status]);

  useEffect(() => {
    if (status === 'authenticated' && isAdmin) {
      void loadStorageStats();
      void loadAllUsers();
    }
  }, [isAdmin, loadAllUsers, loadStorageStats, status]);

  // Redirect away from Super Admin-only pages if the active role is downgraded.
  useEffect(() => {
    const superAdminPages: NavPageId[] = [
      'reset_requests',
      'security_sessions',
      'audit',
      'maintenance',
    ];
    if (isAdmin && !isSuperAdmin && superAdminPages.includes(activePage)) {
      setActivePage('dashboard');
    }
  }, [activePage, isAdmin, isSuperAdmin]);

  const handleNavigate = (page: NavPageId): void => {
    if (page === 'create') {
      setFormMode('create');
      setSelectedRecord(null);
    }
    setActivePage(page);
  };

  const handleToggleMobileSidebar = (): void => {
    setIsMobileSidebarOpen((prev) => !prev);
  };

  const handleFormSuccess = (): void => {
    void loadCollections(catalogFilter);
    void loadAllCollections();
    void loadStorageStats();
    setFormMode('create');
    setSelectedRecord(null);
    setActivePage('catalog');
  };

  const handleEditRecord = (record: CollectionRecord): void => {
    setFormMode('edit');
    setSelectedRecord(record);
    setActivePage('create');
  };

  const handleToggleHiddenRecord = async (record: CollectionRecord): Promise<void> => {
    const nextHidden = record.is_hidden !== 1;
    const response = await window.repoig.collections.setHidden(record.id, nextHidden);
    if (response.success) {
      await loadCollections(catalogFilter);
      await loadAllCollections();
    } else {
      setRecordsError(response.message || 'Gagal mengubah visibilitas koleksi.');
    }
  };

  const handleDeleteRecord = async (record: CollectionRecord): Promise<void> => {
    const response = await window.repoig.collections.delete(record.id);
    if (response.success) {
      await loadCollections(catalogFilter);
      await loadAllCollections();
      await loadStorageStats();
    } else {
      setRecordsError(response.message || 'Gagal menghapus koleksi.');
    }
  };

  const handleSignOut = async (): Promise<void> => {
    setIsPreviewingUserView(false);
    setActivePage('dashboard');
    await signOut();
  };

  if (status === 'loading') {
    return (
      <>
        <WindowControlsPopup />
        <div className="flex min-h-screen items-center justify-center bg-[#CFD8E3] text-sm font-medium text-[#3B4754]">
          Memuat sesi RepoBIG...
        </div>
      </>
    );
  }

  if (status === 'unauthenticated' || isPasswordRecovery) {
    return (
      <>
        <WindowControlsPopup />
        <LoginPage />
      </>
    );
  }

  if (status === 'authenticated' && justAuthenticated) {
    return (
      <>
        <WindowControlsPopup />
        <LoginTransitionScreen
          role={effectiveRole}
          userName={profile?.fullName || profile?.email}
          onComplete={clearJustAuthenticated}
        />
      </>
    );
  }

  if (!isAdmin || isPreviewingUserView) {
    return (
      <>
        <UserPortal
          records={records}
          allRecords={allRecords}
          totalCount={totalRecordsCount}
          page={currentPage}
          pageSize={pageSize}
          totalPages={totalPages}
          isLoading={isLoadingRecords}
          errorMessage={recordsError}
          filter={catalogFilter}
          profile={profile}
          isOnline={isOnline}
          isOfflineGuest={status === 'offline_readonly'}
          isAdminPreview={isAdmin && isPreviewingUserView}
          onFilterChange={setCatalogFilter}
          onRefresh={() => {
            void loadCollections(catalogFilter);
            void loadAllCollections();
          }}
          onOpenChangePassword={() => setIsChangePasswordOpen(true)}
          onSignOut={handleSignOut}
          onExitPreview={() => setIsPreviewingUserView(false)}
        />
        <ChangePasswordModal
          isOpen={isChangePasswordOpen}
          onClose={() => setIsChangePasswordOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#CFD8E3] text-[#1E1E1E]">
      <Sidebar
        activePage={activePage}
        isReadOnly={false}
        isSuperAdmin={effectiveRole === 'super_admin'}
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        userId={profile?.id}
        userName={profile?.nickname || profile?.fullName}
        userEmail={profile?.email}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onNavigate={handleNavigate}
      />

      <div className="flex min-w-0 flex-1 flex-col transition-all duration-200">
        <Topbar
          title={
            activePage === 'create' && formMode === 'edit'
              ? 'Edit Koleksi'
              : activePage === 'create' && formMode === 'duplicate'
                ? 'Duplikat Koleksi'
                : PAGE_TITLES[activePage]
          }
          isOnline={isOnline}
          onToggleMobileSidebar={handleToggleMobileSidebar}
          onPreviewUserView={() => setIsPreviewingUserView(true)}
        />

        <main ref={mainScrollRef} className="no-scrollbar flex-1 overflow-y-auto p-4 sm:p-6">
          {activePage === 'dashboard' ? (
            <Dashboard
              stats={stats}
              records={allRecords}
              users={
                profile
                  ? allUsers.some((u) => u.id === profile.id)
                    ? allUsers.map((u) => (u.id === profile.id ? { ...u, ...profile } : u))
                    : [profile, ...allUsers]
                  : allUsers
              }
              isLoadingUsers={isLoadingUsers}
              isOnline={isOnline}
              isLoading={isLoadingStats}
              errorMessage={statsError}
              isReadOnly={false}
              onRefresh={() => {
                void loadStorageStats();
                void loadAllCollections();
                void loadAllUsers();
              }}
              onCreateNew={() => handleNavigate('create')}
              onOpenCatalog={() => setActivePage('catalog')}
              onOpenUsers={() => setActivePage('users')}
            />
          ) : null}

          {activePage === 'settings' ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">Memuat halaman...</div>
              }
            >
              <Settings
                stats={stats}
                isLoadingStats={isLoadingStats}
                isOnline={isOnline}
                isSuperAdmin={isSuperAdmin}
                onRefreshStats={() => void loadStorageStats()}
                onStorageChanged={() => void loadStorageStats()}
                onDataRestored={() => {
                  void loadStorageStats();
                  void loadCollections(catalogFilter);
                  void loadAllCollections();
                }}
                onOpenChangePassword={() => setIsChangePasswordOpen(true)}
              />
            </Suspense>
          ) : null}

          {activePage === 'catalog' ? (
            <CatalogList
              records={records}
              totalCount={totalRecordsCount}
              page={currentPage}
              pageSize={pageSize}
              totalPages={totalPages}
              isLoading={isLoadingRecords}
              errorMessage={recordsError}
              isReadOnly={false}
              filter={catalogFilter}
              onFilterChange={setCatalogFilter}
              onRefresh={() => void loadCollections(catalogFilter)}
              onCreateNew={() => handleNavigate('create')}
              onEdit={handleEditRecord}
              onToggleHidden={handleToggleHiddenRecord}
              onDelete={handleDeleteRecord}
            />
          ) : null}

          {activePage === 'create' ? (
            <CatalogForm
              mode={formMode}
              initialRecord={selectedRecord}
              onSuccess={handleFormSuccess}
              onCancel={() => setActivePage('catalog')}
            />
          ) : null}

          {activePage === 'ddc' ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Direktori Klasifikasi DDC...
                </div>
              }
            >
              <DdcExplorer />
            </Suspense>
          ) : null}

          {activePage === 'labels' && isAdmin ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Studio Label &amp; QR...
                </div>
              }
            >
              <LabelStudio records={allRecords.length > 0 ? allRecords : records} />
            </Suspense>
          ) : null}

          {activePage === 'pdf_studio' && isAdmin ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Studio PDF Offline...
                </div>
              }
            >
              <PdfStudio records={allRecords.length > 0 ? allRecords : records} />
            </Suspense>
          ) : null}

          {activePage === 'users' && isAdmin ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Kelola Pengguna...
                </div>
              }
            >
              <UserManagement
                isReadOnly={!isSuperAdmin}
                onUsersChanged={() => void loadAllUsers()}
              />
            </Suspense>
          ) : null}

          {activePage === 'reset_requests' && effectiveRole === 'super_admin' ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Permintaan Reset...
                </div>
              }
            >
              <ResetRequestsPage />
            </Suspense>
          ) : null}

          {activePage === 'security_sessions' && effectiveRole === 'super_admin' ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Keamanan & Sesi...
                </div>
              }
            >
              <SecuritySessionsPage />
            </Suspense>
          ) : null}

          {activePage === 'audit' && effectiveRole === 'super_admin' ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Catatan Aktivitas...
                </div>
              }
            >
              <AuditLogPage />
            </Suspense>
          ) : null}

          {activePage === 'maintenance' && effectiveRole === 'super_admin' ? (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Pemeliharaan Sistem...
                </div>
              }
            >
              <SystemMaintenancePage />
            </Suspense>
          ) : null}

          {activePage === 'profile' ? (
            <ProfilePage
              onOpenChangePassword={() => setIsChangePasswordOpen(true)}
              onSignOut={() => void handleSignOut()}
              onProfileSaved={() => void loadAllUsers()}
            />
          ) : null}
        </main>
      </div>

      <ScrollJumpButtons targetRef={mainScrollRef} />

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
}

export default App;
