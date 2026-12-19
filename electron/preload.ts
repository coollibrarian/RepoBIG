import { contextBridge, ipcRenderer } from 'electron';

const repoigApi = {
  auth: {
    setSessionContext: (context: unknown) => ipcRenderer.invoke('auth:setSessionContext', context),
  },
  audit: {
    record: (input: unknown) => ipcRenderer.invoke('audit:record', input),
    list: (search?: string, limit?: number) => ipcRenderer.invoke('audit:list', search, limit),
    exportCsv: (search?: string) => ipcRenderer.invoke('audit:exportCsv', search),
  },
  maintenance: {
    checkIntegrity: () => ipcRenderer.invoke('maintenance:checkIntegrity'),
  },
  credentials: {
    save: (email: string, password: string) => ipcRenderer.invoke('credentials:save', email, password),
    get: (email: string) => ipcRenderer.invoke('credentials:get', email),
    remove: (email: string) => ipcRenderer.invoke('credentials:remove', email),
  },
  system: {
    copyText: (text: string) => ipcRenderer.invoke('system:copyText', text),
  },
  storage: {
    getStats: () => ipcRenderer.invoke('storage:getStats'),
    selectFolder: () => ipcRenderer.invoke('storage:selectFolder'),
    getSettings: () => ipcRenderer.invoke('storage:getSettings'),
    selectFile: () => ipcRenderer.invoke('storage:selectFile'),
    openFile: (relativePath: string) => ipcRenderer.invoke('storage:openFile', relativePath),
    getCoverThumbnail: (relativePath: string) =>
      ipcRenderer.invoke('storage:getCoverThumbnail', relativePath),
    saveCoverThumbnail: (relativePath: string, dataUrl: string) =>
      ipcRenderer.invoke('storage:saveCoverThumbnail', relativePath, dataUrl),
    openExternalUrl: (url: string) => ipcRenderer.invoke('storage:openExternalUrl', url),
  },
  collections: {
    list: (filter?: unknown) => ipcRenderer.invoke('collections:list', filter),
    listPaged: (filter?: unknown) => ipcRenderer.invoke('collections:listPaged', filter),
    setHidden: (id: number, isHidden: boolean) =>
      ipcRenderer.invoke('collections:setHidden', id, isHidden),
    getById: (id: number) => ipcRenderer.invoke('collections:getById', id),
    create: (payload: unknown) => ipcRenderer.invoke('collections:create', payload),
    update: (id: number, payload: unknown) => ipcRenderer.invoke('collections:update', id, payload),
    delete: (id: number) => ipcRenderer.invoke('collections:delete', id),
  },
  backup: {
    createFull: () => ipcRenderer.invoke('backup:createFull'),
    restoreFull: () => ipcRenderer.invoke('backup:restoreFull'),
  },
  export: {
    data: (format: 'xlsx' | 'csv') => ipcRenderer.invoke('export:data', format),
  },
  profile: {
    getPhoto: (userId: string) => ipcRenderer.invoke('profile:getPhoto', userId),
    uploadPhoto: (userId: string) => ipcRenderer.invoke('profile:uploadPhoto', userId),
    deletePhoto: (userId: string) => ipcRenderer.invoke('profile:deletePhoto', userId),
  },
  windowControl: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  },
};

contextBridge.exposeInMainWorld('repoig', repoigApi);
