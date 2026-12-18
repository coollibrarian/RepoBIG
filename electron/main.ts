import path from 'path';
import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { closeDatabase, initDatabase } from './db/database';
import { createFullBackup, restoreFullBackup } from './services/backupService';
import {
  handleCreateCollection,
  handleDeleteCollection,
  handleGetCollectionById,
  handleListCollections,
  handleUpdateCollection,
} from './services/collectionService';
import { exportCatalogData } from './services/exportService';
import type { ExportFormat } from './services/exportService';
import {
  getSettingsInfo,
  getStorageStats,
  openStorageFile,
  selectAttachmentFile,
  selectStorageFolder,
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
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 820,
    minWidth: 1100,
    minHeight: 700,
    title: 'RepoIG — Repositori Informasi Geospasial PKIG BIG',
    backgroundColor: '#F8FAFC',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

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
 * Registers all Electron IPC handlers for the renderer process.
 */
function registerIpcHandlers(): void {
  ipcMain.handle('storage:getStats', () => {
    return getStorageStats();
  });

  ipcMain.handle('storage:selectFolder', async () => {
    return selectStorageFolder(mainWindow);
  });

  ipcMain.handle('storage:getSettings', () => {
    return getSettingsInfo();
  });

  ipcMain.handle('storage:selectFile', async () => {
    return selectAttachmentFile(mainWindow);
  });

  ipcMain.handle('storage:openFile', (_event, relativePath: string) => {
    return openStorageFile(relativePath);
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

  ipcMain.handle('collections:getById', (_event, id: number) => {
    return handleGetCollectionById(id);
  });

  ipcMain.handle('collections:create', (_event, payload: unknown) => {
    return handleCreateCollection(payload);
  });

  ipcMain.handle('collections:update', (_event, id: number, payload: unknown) => {
    return handleUpdateCollection(id, payload);
  });

  ipcMain.handle('collections:delete', (_event, id: number) => {
    return handleDeleteCollection(id);
  });

  ipcMain.handle('backup:createFull', async () => {
    return createFullBackup(mainWindow);
  });

  ipcMain.handle('backup:restoreFull', async () => {
    return restoreFullBackup(mainWindow);
  });

  ipcMain.handle('export:data', async (_event, format: ExportFormat) => {
    return exportCatalogData(mainWindow, format);
  });
}

app.whenReady().then(() => {
  initDatabase();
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
