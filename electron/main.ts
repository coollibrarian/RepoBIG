import fs from 'fs';
import path from 'path';
import { app, BrowserWindow, clipboard, ipcMain, session, shell } from 'electron';
import { closeDatabase, initDatabase } from './db/database';
import { exportAuditLogsCsv, listAuditLogs, recordAuditLog } from './services/auditService';
import { createFullBackup, restoreFullBackup } from './services/backupService';
import {
  getRememberedCredential,
  removeRememberedCredential,
  saveRememberedCredential,
} from './services/credentialService';
import {
  handleCreateCollection,
  handleDeleteCollection,
  handleGetCollectionById,
  handleListCollections,
  handleListCollectionsPaged,
  handleSetCollectionHidden,
  handleUpdateCollection,
} from './services/collectionService';
import { exportCatalogData } from './services/exportService';
import type { ExportFormat } from './services/exportService';
import { runDatabaseIntegrityCheck } from './services/maintenanceService';
import {
  getActiveSessionContext,
  isRoleEscalation,
  isTrustedIpcSender,
  requireAdminAccess,
  requireSuperAdminAccess,
  setActiveSessionContext,
} from './services/sessionGuardService';
import type { SessionRole } from './services/sessionGuardService';
import {
  deleteProfilePhoto,
  getCoverThumbnail,
  getProfilePhoto,
  getSettingsInfo,
  getStorageStats,
  openStorageFile,
  saveCoverThumbnail,
  selectAttachmentFile,
  selectStorageFolder,
  uploadProfilePhoto,
} from './services/storageService';
import type { CollectionFilterParams } from './db/queries';

let mainWindow: BrowserWindow | null = null;

/**
 * Validates whether a URL uses an allowed HTTP/HTTPS protocol before opening externally.
 */
function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Creates the hardened main application BrowserWindow.
 */
function createMainWindow(): void {
  const iconPath = path.join(__dirname, '../build/icon.ico');
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 820,
    minWidth: 1100,
    minHeight: 700,
    frame: false,
    autoHideMenuBar: true,
    title: 'RepoBIG | Repositori Informasi Geospasial BIG',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#CFD8E3',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.maximize();

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const devServerUrl = process.env.VITE_DEV_SERVER_URL ?? 'http://localhost:5173';
    const isDevLocal = !app.isPackaged && navigationUrl.startsWith(devServerUrl);
    const isProdFile = app.isPackaged && navigationUrl.startsWith('file://');
    if (!isDevLocal && !isProdFile) {
      event.preventDefault();
    }
  });

  if (!app.isPackaged) {
    const devUrl = process.env.VITE_DEV_SERVER_URL ?? 'http://localhost:5173';
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Blocks IPC invocations originating outside the main BrowserWindow mainFrame.
 */
function denyUntrustedSender<T>(
  event: Electron.IpcMainInvokeEvent,
  channel: string
): { success: false; data: T | null; message: string } | null {
  if (isTrustedIpcSender(event, mainWindow)) {
    return null;
  }
  recordAuditLog({
    action: 'UNAUTHORIZED_ATTEMPT',
    target: channel,
    details: 'Permintaan IPC berasal dari frame/sumber yang tidak dipercaya.',
  });
  return {
    success: false,
    data: null,
    message: 'Akses ditolak: sumber permintaan IPC tidak dipercaya.',
  };
}

/**
 * Verifies a Supabase access token against the configured project's auth + profiles API
 * when main-process environment variables are available. Returns the verified role, or
 * null when verification is rejected.
 */
async function verifyElevatedRoleWithSupabase(
  requestedRole: SessionRole,
  accessToken: string | undefined
): Promise<SessionRole | 'SKIP'> {
  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim() ?? '';
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('your-project-id')) {
    return 'SKIP';
  }
  if (!accessToken || accessToken.split('.').length !== 3) {
    return 'user';
  }

  try {
    const authRes = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!authRes.ok) {
      return 'guest';
    }
    const authUser = (await authRes.json()) as {
      id?: string;
      app_metadata?: { role?: unknown };
    };
    if (!authUser.id) {
      return 'guest';
    }
    if (authUser.app_metadata?.role === 'super_admin' || authUser.app_metadata?.role === 'admin') {
      return authUser.app_metadata.role;
    }

    const profileRes = await fetch(
      `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/profiles?select=role&id=eq.${encodeURIComponent(authUser.id)}`,
      {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!profileRes.ok) {
      return 'user';
    }
    const rows = (await profileRes.json()) as Array<{ role?: unknown }>;
    const verifiedRole = rows[0]?.role;
    if (verifiedRole === 'super_admin' || verifiedRole === 'admin') {
      return verifiedRole;
    }
    return requestedRole === 'guest' ? 'guest' : 'user';
  } catch {
    return 'SKIP';
  }
}

/**
 * Registers all Electron IPC handlers for the renderer process.
 */
function registerIpcHandlers(): void {
  ipcMain.handle('auth:setSessionContext', async (event, context: unknown) => {
    const untrusted = denyUntrustedSender<boolean>(event, 'auth:setSessionContext');
    if (untrusted) {
      return untrusted;
    }

    const previous = getActiveSessionContext();
    let effectivePayload = context;

    if (typeof context === 'object' && context !== null) {
      const raw = context as {
        role?: unknown;
        actorEmail?: unknown;
        actorName?: unknown;
        accessToken?: unknown;
      };
      const requestedRole: SessionRole =
        raw.role === 'super_admin'
          ? 'super_admin'
          : raw.role === 'admin'
            ? 'admin'
            : raw.role === 'user'
              ? 'user'
              : 'guest';

      let resolvedRole = requestedRole;
      if (requestedRole === 'admin' || requestedRole === 'super_admin') {
        const verified = await verifyElevatedRoleWithSupabase(
          requestedRole,
          typeof raw.accessToken === 'string' ? raw.accessToken : undefined
        );
        if (verified !== 'SKIP') {
          resolvedRole = verified;
        }
      }

      effectivePayload = {
        role: resolvedRole,
        actorEmail: raw.actorEmail,
        actorName: raw.actorName,
      };
    }

    const updated = setActiveSessionContext(effectivePayload);
    if (isRoleEscalation(previous.role, updated.role) && updated.role !== 'user') {
      recordAuditLog({
        action: 'SESSION_ROLE_SYNC',
        actorEmail: updated.actorEmail || 'system',
        actorRole: updated.role,
        target: 'auth:setSessionContext',
        details: `Konteks sesi IPC berubah: ${previous.role} -> ${updated.role}`,
      });
    }

    return {
      success: true,
      data: true,
      message: 'Konteks sesi diperbarui.',
    };
  });

  ipcMain.handle('audit:record', (event, input: unknown) => {
    const untrusted = denyUntrustedSender<boolean>(event, 'audit:record');
    if (untrusted) {
      return untrusted;
    }
    if (typeof input === 'object' && input !== null) {
      const payload = input as {
        action?: unknown;
        target?: unknown;
        details?: unknown;
        actorEmail?: unknown;
        actorRole?: unknown;
      };
      if (typeof payload.action === 'string' && payload.action.trim()) {
        const session = getActiveSessionContext();
        const isAuthLifecycleEvent =
          payload.action.startsWith('AUTH_') ||
          payload.action.startsWith('SECURITY_') ||
          payload.action === 'OFFLINE_USER_MODE';
        recordAuditLog({
          action: payload.action,
          target: typeof payload.target === 'string' ? payload.target : '',
          details: typeof payload.details === 'string' ? payload.details : '',
          actorEmail:
            isAuthLifecycleEvent && typeof payload.actorEmail === 'string'
              ? payload.actorEmail
              : session.actorEmail || undefined,
          actorRole:
            isAuthLifecycleEvent && typeof payload.actorRole === 'string'
              ? payload.actorRole
              : session.role,
        });
      }
    }
    return {
      success: true,
      data: true,
      message: 'Audit log tercatat.',
    };
  });

  ipcMain.handle('audit:list', (event, search?: string, limit?: number) => {
    const untrusted = denyUntrustedSender(event, 'audit:list');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireSuperAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'audit:list' });
      return denied;
    }
    return listAuditLogs(typeof search === 'string' ? search : '', limit);
  });

  ipcMain.handle('audit:exportCsv', async (event, search?: string) => {
    const untrusted = denyUntrustedSender(event, 'audit:exportCsv');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireSuperAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'audit:exportCsv' });
      return denied;
    }
    return exportAuditLogsCsv(mainWindow, typeof search === 'string' ? search : '');
  });

  ipcMain.handle('maintenance:checkIntegrity', (event) => {
    const untrusted = denyUntrustedSender(event, 'maintenance:checkIntegrity');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireSuperAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'maintenance:checkIntegrity' });
      return denied;
    }
    const result = runDatabaseIntegrityCheck();
    recordAuditLog({
      action: 'MAINTENANCE_CHECK',
      target: 'repoig.db',
      details: result.message,
    });
    return result;
  });

  ipcMain.handle('credentials:save', (_event, email: string, password: string) => {
    if (typeof email !== 'string' || typeof password !== 'string') {
      return { success: false, data: false, message: 'Input kredensial tidak valid.' };
    }
    return saveRememberedCredential(email, password);
  });

  ipcMain.handle('credentials:get', (_event, email: string) => {
    if (typeof email !== 'string') {
      return { success: false, data: null, message: 'Email tidak valid.' };
    }
    return getRememberedCredential(email);
  });

  ipcMain.handle('credentials:remove', (_event, email: string) => {
    if (typeof email !== 'string') {
      return { success: false, data: false, message: 'Email tidak valid.' };
    }
    return removeRememberedCredential(email);
  });

  ipcMain.handle('system:copyText', (_event, text: string) => {
    try {
      if (typeof text !== 'string') {
        return { success: false, data: false, message: 'Teks tidak valid.' };
      }
      clipboard.writeText(text);
      return { success: true, data: true, message: 'Teks berhasil disalin.' };
    } catch (error) {
      return {
        success: false,
        data: false,
        message: error instanceof Error ? error.message : 'Gagal menyalin teks.',
      };
    }
  });

  ipcMain.handle('storage:getStats', () => {
    return getStorageStats();
  });

  ipcMain.handle('storage:selectFolder', async (event) => {
    const untrusted = denyUntrustedSender(event, 'storage:selectFolder');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireSuperAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'storage:selectFolder' });
      return denied;
    }
    const result = await selectStorageFolder(mainWindow);
    if (result.success && result.data) {
      recordAuditLog({
        action: 'STORAGE_PATH_CHANGED',
        target: result.data,
        details: 'Folder penyimpanan lokal diubah.',
      });
    }
    return result;
  });

  ipcMain.handle('storage:getSettings', () => {
    return getSettingsInfo();
  });

  ipcMain.handle('storage:selectFile', async (event) => {
    const untrusted = denyUntrustedSender(event, 'storage:selectFile');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'storage:selectFile' });
      return denied;
    }
    return selectAttachmentFile(mainWindow);
  });

  ipcMain.handle('storage:openFile', (_event, relativePath: string) => {
    return openStorageFile(relativePath);
  });

  ipcMain.handle('storage:getCoverThumbnail', (_event, relativePath: string) => {
    return getCoverThumbnail(relativePath);
  });

  ipcMain.handle('storage:saveCoverThumbnail', (_event, relativePath: string, dataUrl: string) => {
    return saveCoverThumbnail(relativePath, dataUrl);
  });

  ipcMain.handle('storage:openExternalUrl', async (_event, rawUrl: string) => {
    if (!isSafeExternalUrl(rawUrl)) {
      return {
        success: false,
        data: false,
        message: 'Tautan URL tidak valid atau tidak menggunakan protokol http/https.',
      };
    }
    await shell.openExternal(rawUrl);
    return {
      success: true,
      data: true,
      message: 'Tautan dibuka di peramban.',
    };
  });

  ipcMain.handle('collections:list', (_event, filter?: CollectionFilterParams) => {
    return handleListCollections(filter);
  });

  ipcMain.handle('collections:listPaged', (_event, filter?: CollectionFilterParams) => {
    return handleListCollectionsPaged(filter);
  });

  ipcMain.handle('collections:setHidden', (event, id: number, isHidden: boolean) => {
    const untrusted = denyUntrustedSender(event, 'collections:setHidden');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'collections:setHidden' });
      return denied;
    }
    const result = handleSetCollectionHidden(id, Boolean(isHidden));
    if (result.success && result.data) {
      recordAuditLog({
        action: isHidden ? 'COLLECTION_HIDE' : 'COLLECTION_UNHIDE',
        target: `#${id} ${result.data.title}`,
        details: isHidden
          ? 'Koleksi disembunyikan dari tampilan pengguna.'
          : 'Koleksi ditampilkan kembali ke pengguna.',
      });
    }
    return result;
  });

  ipcMain.handle('collections:getById', (_event, id: number) => {
    return handleGetCollectionById(id);
  });

  ipcMain.handle('collections:create', (event, payload: unknown) => {
    const untrusted = denyUntrustedSender(event, 'collections:create');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'collections:create' });
      return denied;
    }
    const result = handleCreateCollection(payload);
    if (result.success && result.data) {
      recordAuditLog({
        action: 'COLLECTION_CREATE',
        target: result.data.title,
        details: `ID #${result.data.id} (${result.data.collection_type})`,
      });
    }
    return result;
  });

  ipcMain.handle('collections:update', (event, id: number, payload: unknown) => {
    const untrusted = denyUntrustedSender(event, `collections:update:${id}`);
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: `collections:update:${id}` });
      return denied;
    }
    const result = handleUpdateCollection(id, payload);
    if (result.success && result.data) {
      recordAuditLog({
        action: 'COLLECTION_UPDATE',
        target: result.data.title,
        details: `ID #${result.data.id} (${result.data.collection_type})`,
      });
    }
    return result;
  });

  ipcMain.handle('collections:delete', (event, id: number) => {
    const untrusted = denyUntrustedSender(event, `collections:delete:${id}`);
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: `collections:delete:${id}` });
      return denied;
    }
    const result = handleDeleteCollection(id);
    if (result.success) {
      recordAuditLog({
        action: 'COLLECTION_DELETE',
        target: `ID #${id}`,
        details: 'Koleksi dihapus dari repositori lokal.',
      });
    }
    return result;
  });

  ipcMain.handle('backup:createFull', async (event) => {
    const untrusted = denyUntrustedSender(event, 'backup:createFull');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'backup:createFull' });
      return denied;
    }
    const result = await createFullBackup(mainWindow);
    if (result.success && result.data) {
      recordAuditLog({
        action: 'BACKUP_CREATE',
        target: result.data.filePath,
        details: 'Backup penuh (.zip) berhasil dibuat.',
      });
    }
    return result;
  });

  ipcMain.handle('backup:restoreFull', async (event) => {
    const untrusted = denyUntrustedSender(event, 'backup:restoreFull');
    if (untrusted) {
      return untrusted;
    }
    const denied = requireSuperAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'backup:restoreFull' });
      return denied;
    }
    const result = await restoreFullBackup(mainWindow);
    if (result.success && result.data) {
      recordAuditLog({
        action: 'BACKUP_RESTORE',
        target: result.data.restoredFrom,
        details: `${result.data.restoredFilesCount} berkas dipulihkan.`,
      });
    }
    return result;
  });

  ipcMain.handle('export:data', async (event, format: ExportFormat) => {
    const untrusted = denyUntrustedSender(event, `export:data:${format}`);
    if (untrusted) {
      return untrusted;
    }
    const denied = requireAdminAccess();
    if (denied) {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: `export:data:${format}` });
      return denied;
    }
    const result = await exportCatalogData(mainWindow, format);
    if (result.success && result.data) {
      recordAuditLog({
        action: 'CATALOG_EXPORT',
        target: result.data.filePath,
        details: `Ekspor ${result.data.rowCount} baris (${result.data.format.toUpperCase()}).`,
      });
    }
    return result;
  });

  ipcMain.handle('profile:getPhoto', (_event, userId: string) => {
    return getProfilePhoto(typeof userId === 'string' ? userId : '');
  });

  ipcMain.handle('profile:uploadPhoto', async (event, userId: string) => {
    const untrusted = denyUntrustedSender<null>(event, 'profile:uploadPhoto');
    if (untrusted) {
      return untrusted;
    }
    if (getActiveSessionContext().role === 'guest') {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'profile:uploadPhoto' });
      return {
        success: false,
        data: null,
        message: 'Akses ditolak: silakan masuk akun terlebih dahulu untuk mengunggah foto profil.',
      };
    }
    return uploadProfilePhoto(mainWindow, typeof userId === 'string' ? userId : '');
  });

  ipcMain.handle('profile:deletePhoto', (event, userId: string) => {
    const untrusted = denyUntrustedSender<boolean>(event, 'profile:deletePhoto');
    if (untrusted) {
      return untrusted;
    }
    if (getActiveSessionContext().role === 'guest') {
      recordAuditLog({ action: 'UNAUTHORIZED_ATTEMPT', target: 'profile:deletePhoto' });
      return {
        success: false,
        data: false,
        message: 'Akses ditolak: silakan masuk akun terlebih dahulu untuk menghapus foto profil.',
      };
    }
    return deleteProfilePhoto(typeof userId === 'string' ? userId : '');
  });

  ipcMain.handle('window:minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.minimize();
    }
    return { success: true, data: true, message: 'Jendela diminimalkan.' };
  });

  ipcMain.handle('window:toggleMaximize', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return { success: false, data: false, message: 'Jendela tidak tersedia.' };
    }
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    const maximized = mainWindow.isMaximized();
    return {
      success: true,
      data: maximized,
      message: maximized ? 'Jendela dimaksimalkan.' : 'Ukuran jendela dipulihkan.',
    };
  });

  ipcMain.handle('window:isMaximized', () => {
    const maximized = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isMaximized());
    return { success: true, data: maximized, message: 'Status jendela.' };
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close();
    }
    return { success: true, data: true, message: 'Menutup jendela.' };
  });
}

app.whenReady().then(() => {
  initDatabase();

  // Deny unsolicited browser hardware/sensor permission requests (camera, mic, geolocation, etc.)
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  // Enforce strict Content Security Policy in packaged production builds
  if (app.isPackaged) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      const csp = [
        "default-src 'self'",
        "script-src 'self'",
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "frame-src 'self' blob:",
        "object-src 'self' blob:",
        "connect-src 'self' data: blob: https://*.supabase.co wss://*.supabase.co https://www.emsifa.com",
        "font-src 'self' data:",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ');

      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp],
        },
      });
    });
  }

  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  closeDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
