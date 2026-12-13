import { contextBridge } from 'electron';

// The only bridge the page gets. Add small, named functions here; never expose ipcRenderer itself.
contextBridge.exposeInMainWorld('app', {
  versions: { electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node },
});
