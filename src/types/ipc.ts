import type { CollectionInputPayload, CollectionListFilter, CollectionRecord } from './collection';

export type CollectionType = 'PETA' | 'SERI_BIG' | 'KARYA_STAF' | 'EBOOK_OA';

export interface IpcResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}

export interface PillarStorageStats {
  collectionType: CollectionType;
  count: number;
  totalBytes: number;
}

export interface StorageStats {
  storageRootPath: string;
  dbSizeBytes: number;
  totalFilesBytes: number;
  totalCollections: number;
  pillarStats: PillarStorageStats[];
  driveTotalBytes: number;
  driveFreeBytes: number;
  driveUsedPercent: number;
  isStorageWarning: boolean;
  lastBackupDate: string | null;
}

export interface AppSettingsInfo {
  storageRootPath: string;
  lastBackupDate: string | null;
}

export interface RepoIgApi {
  storage: {
    getStats: () => Promise<IpcResponse<StorageStats>>;
    selectFolder: () => Promise<IpcResponse<string>>;
    getSettings: () => Promise<IpcResponse<AppSettingsInfo>>;
  };
  collections: {
    list: (filter?: CollectionListFilter) => Promise<IpcResponse<CollectionRecord[]>>;
    getById: (id: number) => Promise<IpcResponse<CollectionRecord>>;
    create: (payload: CollectionInputPayload) => Promise<IpcResponse<CollectionRecord>>;
    update: (id: number, payload: CollectionInputPayload) => Promise<IpcResponse<CollectionRecord>>;
    delete: (id: number) => Promise<IpcResponse<boolean>>;
  };
}

declare global {
  interface Window {
    repoig: RepoIgApi;
  }
}
