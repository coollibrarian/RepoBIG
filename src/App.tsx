import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { CatalogForm } from '@/pages/CatalogForm';
import { CatalogList } from '@/pages/CatalogList';
import { Dashboard } from '@/pages/Dashboard';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { Settings } from '@/pages/Settings';
import type { ReactElement } from 'react';
import type { NavPageId } from '@/components/layout/Sidebar';
import type { CatalogFormMode } from '@/pages/CatalogForm';
import type { CollectionListFilter, CollectionRecord } from '@/types/collection';
import type { StorageStats } from '@/types/ipc';

const PAGE_TITLES: Record<NavPageId, string> = {
  dashboard: 'Dashboard',
  catalog: 'Katalog Koleksi',
  create: 'Tambah Koleksi',
  labels: 'Label Studio',
  settings: 'Pengaturan',
};

/**
 * Root application shell managing navigation, Read-Only mode, storage metrics, and catalog state.
 */
export function App(): ReactElement {
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [isReadOnly, setIsReadOnly] = useState(false);

  const [catalogFilter, setCatalogFilter] = useState<CollectionListFilter>({
    search: '',
    collectionType: 'ALL',
    publishYear: null,
    scale: '',
  });

  const [stats, setStats] = useState<StorageStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [records, setRecords] = useState<CollectionRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);

  const [formMode, setFormMode] = useState<CatalogFormMode>('create');
  const [selectedRecord, setSelectedRecord] = useState<CollectionRecord | null>(null);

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

  const loadCollections = useCallback(async (filter: CollectionListFilter): Promise<void> => {
    setIsLoadingRecords(true);
    setRecordsError(null);
    try {
      const response = await window.repoig.collections.list(filter);
      if (response.success && response.data) {
        setRecords(response.data);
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
  }, []);

  useEffect(() => {
    void loadStorageStats();
  }, [loadStorageStats]);

  useEffect(() => {
    void loadCollections(catalogFilter);
  }, [catalogFilter, loadCollections]);

  const handleToggleReadOnly = (): void => {
    setIsReadOnly((prev) => {
      const next = !prev;
      if (next && (activePage === 'create' || activePage === 'settings')) {
        setActivePage('dashboard');
      }
      return next;
    });
  };

  const handleNavigate = (page: NavPageId): void => {
    if (page === 'create') {
      setFormMode('create');
      setSelectedRecord(null);
    }
    setActivePage(page);
  };

  const handleQuickSearchChange = (value: string): void => {
    setCatalogFilter((prev) => ({ ...prev, search: value }));
  };

  const handleQuickSearchSubmit = (): void => {
    setActivePage('catalog');
  };

  const handleFormSuccess = (): void => {
    void loadCollections(catalogFilter);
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

  const handleDuplicateRecord = (record: CollectionRecord): void => {
    setFormMode('duplicate');
    setSelectedRecord(record);
    setActivePage('create');
  };

  const handleDeleteRecord = async (record: CollectionRecord): Promise<void> => {
    const response = await window.repoig.collections.delete(record.id);
    if (response.success) {
      await loadCollections(catalogFilter);
      await loadStorageStats();
    } else {
      setRecordsError(response.message || 'Gagal menghapus koleksi.');
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar activePage={activePage} isReadOnly={isReadOnly} onNavigate={handleNavigate} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={
            activePage === 'create' && formMode === 'edit'
              ? 'Edit Koleksi'
              : activePage === 'create' && formMode === 'duplicate'
                ? 'Duplikat Koleksi'
                : PAGE_TITLES[activePage]
          }
          quickSearch={catalogFilter.search ?? ''}
          isReadOnly={isReadOnly}
          onQuickSearchChange={handleQuickSearchChange}
          onQuickSearchSubmit={handleQuickSearchSubmit}
          onToggleReadOnly={handleToggleReadOnly}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {activePage === 'dashboard' ? (
            <Dashboard
              stats={stats}
              isLoading={isLoadingStats}
              errorMessage={statsError}
              isReadOnly={isReadOnly}
              onRefresh={() => void loadStorageStats()}
              onOpenSettings={() => setActivePage('settings')}
            />
          ) : null}

          {activePage === 'settings' ? (
            <Settings stats={stats} onStorageChanged={() => void loadStorageStats()} />
          ) : null}

          {activePage === 'catalog' ? (
            <CatalogList
              records={records}
              isLoading={isLoadingRecords}
              errorMessage={recordsError}
              isReadOnly={isReadOnly}
              filter={catalogFilter}
              onFilterChange={setCatalogFilter}
              onRefresh={() => void loadCollections(catalogFilter)}
              onCreateNew={() => handleNavigate('create')}
              onEdit={handleEditRecord}
              onDuplicate={handleDuplicateRecord}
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

          {activePage === 'labels' ? (
            <PlaceholderPage
              title="Label Studio"
              description="Generator Nomor Panggil dan cetak massal label + QR Code ke PDF ukuran A4."
              phaseLabel="Phase 4"
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default App;
