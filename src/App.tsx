import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Dashboard } from '@/pages/Dashboard';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { Settings } from '@/pages/Settings';
import type { ReactElement } from 'react';
import type { NavPageId } from '@/components/layout/Sidebar';
import type { StorageStats } from '@/types/ipc';

const PAGE_TITLES: Record<NavPageId, string> = {
  dashboard: 'Dashboard',
  catalog: 'Katalog Koleksi',
  create: 'Tambah Koleksi',
  labels: 'Label Studio',
  settings: 'Pengaturan',
};

/**
 * Root application shell managing navigation, Read-Only mode, and storage metrics.
 */
export function App(): ReactElement {
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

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

  useEffect(() => {
    void loadStorageStats();
  }, [loadStorageStats]);

  const handleToggleReadOnly = (): void => {
    setIsReadOnly((prev) => {
      const next = !prev;
      if (next && (activePage === 'create' || activePage === 'settings')) {
        setActivePage('dashboard');
      }
      return next;
    });
  };

  const handleQuickSearchSubmit = (): void => {
    setActivePage('catalog');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar activePage={activePage} isReadOnly={isReadOnly} onNavigate={setActivePage} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={PAGE_TITLES[activePage]}
          quickSearch={quickSearch}
          isReadOnly={isReadOnly}
          onQuickSearchChange={setQuickSearch}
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
            <PlaceholderPage
              title="Katalog Koleksi"
              description={
                quickSearch
                  ? `Pencarian cepat untuk: "${quickSearch}".`
                  : 'Daftar koleksi 4 pilar dengan pencarian instan, filter, dan Built-in Viewer.'
              }
              phaseLabel="Phase 3"
            />
          ) : null}

          {activePage === 'create' ? (
            <PlaceholderPage
              title="Tambah Koleksi"
              description="Form katalogisasi dinamis 4 pilar (Peta, Seri BIG, Karya Staf, E-Book OA) dan auto-fill RDA."
              phaseLabel="Phase 2"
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
