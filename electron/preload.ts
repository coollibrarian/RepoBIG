import { contextBridge, ipcRenderer } from 'electron';

const repoigApi = {
  storage: {
    getStats: () => ipcRenderer.invoke('storage:getStats'),
    selectFolder: () => ipcRenderer.invoke('storage:selectFolder'),
    getSettings: () => ipcRenderer.invoke('storage:getSettings'),
  },
};

contextBridge.exposeInMainWorld('repoig', repoigApi);
