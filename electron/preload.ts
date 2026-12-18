import { contextBridge, ipcRenderer } from 'electron';

const repoigApi = {
  storage: {
    getStats: () => ipcRenderer.invoke('storage:getStats'),
    selectFolder: () => ipcRenderer.invoke('storage:selectFolder'),
    getSettings: () => ipcRenderer.invoke('storage:getSettings'),
    selectFile: () => ipcRenderer.invoke('storage:selectFile'),
    openFile: (relativePath: string) => ipcRenderer.invoke('storage:openFile', relativePath),
    openExternalUrl: (url: string) => ipcRenderer.invoke('storage:openExternalUrl', url),
  },
  collections: {
    list: (filter?: unknown) => ipcRenderer.invoke('collections:list', filter),
    getById: (id: number) => ipcRenderer.invoke('collections:getById', id),
    create: (payload: unknown) => ipcRenderer.invoke('collections:create', payload),
    update: (id: number, payload: unknown) => ipcRenderer.invoke('collections:update', id, payload),
    delete: (id: number) => ipcRenderer.invoke('collections:delete', id),
  },
};

contextBridge.exposeInMainWorld('repoig', repoigApi);
