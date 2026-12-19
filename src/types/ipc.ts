import type {
  CollectionInputPayload,
  CollectionListFilter,
  CollectionRecord,
  PaginatedCollectionsResult,
} from './collection';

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

export interface SelectedFileInfo {
  sourcePath: string;
  fileName: string;
  fileSizeBytes: number;
}

export interface OpenedFileData {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface ProfilePhotoData {
  relativePath: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  dataUrl: string;
}

export interface BackupResult {
  filePath: string;
  lastBackupDate: string;
}

export interface RestoreResult {
  restoredFrom: string;
  restoredFilesCount: number;
}

export type ExportFormat = 'xlsx' | 'csv';

export interface ExportResult {
  filePath: string;
  rowCount: number;
  format: ExportFormat;
}

export type SessionRole = 'super_admin' | 'admin' | 'user' | 'guest';

export interface MaintenanceReport {
  integrityResult: string;
  isHealthy: boolean;
  dbPath: string;
  dbSizeBytes: number;
  walSizeBytes: number;
  snapshotExists: boolean;
  snapshotSizeBytes: number;
  storageRootPath: string;
  storageRootExists: boolean;
  collectionsCount: number;
  auditLogsCount: number;
  checkedAt: string;
}

export interface SessionContextPayload {
  role: SessionRole;
  actorEmail: string;
  actorName: string;
  accessToken?: string;
}

export interface AuditLogInput {
  action: string;
  target?: string;
  details?: string;
  actorEmail?: string;
  actorRole?: string;
}

export interface AuditLogRecord {
  id: number;
  actor_email: string;
  actor_role: string;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

export interface RepoIgApi {
  auth: {
    setSessionContext: (context: SessionContextPayload) => Promise<IpcResponse<boolean>>;
  };
  audit: {
    record: (input: AuditLogInput) => Promise<IpcResponse<boolean>>;
    list: (search?: string, limit?: number) => Promise<IpcResponse<AuditLogRecord[]>>;
    exportCsv: (search?: string) => Promise<IpcResponse<{ filePath: string; rowCount: number }>>;
  };
  maintenance: {
    checkIntegrity: () => Promise<IpcResponse<MaintenanceReport>>;
  };
  credentials: {
    save: (email: string, password: string) => Promise<IpcResponse<boolean>>;
    get: (email: string) => Promise<IpcResponse<string | null>>;
    remove: (email: string) => Promise<IpcResponse<boolean>>;
  };
  system: {
    copyText: (text: string) => Promise<IpcResponse<boolean>>;
  };
  storage: {
    getStats: () => Promise<IpcResponse<StorageStats>>;
    selectFolder: () => Promise<IpcResponse<string>>;
    getSettings: () => Promise<IpcResponse<AppSettingsInfo>>;
    selectFile: () => Promise<IpcResponse<SelectedFileInfo>>;
    openFile: (relativePath: string) => Promise<IpcResponse<OpenedFileData>>;
    getCoverThumbnail: (relativePath: string) => Promise<IpcResponse<string | null>>;
    saveCoverThumbnail: (relativePath: string, dataUrl: string) => Promise<IpcResponse<boolean>>;
    openExternalUrl: (url: string) => Promise<IpcResponse<boolean>>;
  };
  collections: {
    list: (filter?: CollectionListFilter) => Promise<IpcResponse<CollectionRecord[]>>;
    listPaged: (
      filter?: CollectionListFilter
    ) => Promise<IpcResponse<PaginatedCollectionsResult>>;
    getById: (id: number) => Promise<IpcResponse<CollectionRecord>>;
    create: (payload: CollectionInputPayload) => Promise<IpcResponse<CollectionRecord>>;
    update: (id: number, payload: CollectionInputPayload) => Promise<IpcResponse<CollectionRecord>>;
    setHidden: (id: number, isHidden: boolean) => Promise<IpcResponse<CollectionRecord>>;
    delete: (id: number) => Promise<IpcResponse<boolean>>;
  };
  backup: {
    createFull: () => Promise<IpcResponse<BackupResult>>;
    restoreFull: () => Promise<IpcResponse<RestoreResult>>;
  };
  export: {
    data: (format: ExportFormat) => Promise<IpcResponse<ExportResult>>;
  };
  profile: {
    getPhoto: (userId: string) => Promise<IpcResponse<ProfilePhotoData | null>>;
    uploadPhoto: (userId: string) => Promise<IpcResponse<ProfilePhotoData>>;
    deletePhoto: (userId: string) => Promise<IpcResponse<boolean>>;
  };
  windowControl: {
    minimize: () => Promise<IpcResponse<boolean>>;
    toggleMaximize: () => Promise<IpcResponse<boolean>>;
    close: () => Promise<IpcResponse<boolean>>;
    isMaximized: () => Promise<IpcResponse<boolean>>;
  };
}

declare global {
  interface Window {
    repoig: RepoIgApi;
  }
}
