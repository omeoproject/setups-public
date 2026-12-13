// The only bridge between the page and the main process: a fixed list of channels.
const { contextBridge, ipcRenderer } = require('electron');

const CHANNELS = new Set([
  'app:state', 'settings:save', 'lib:read', 'lib:write', 'lib:delete', 'lib:newPart', 'lib:duplicate', 'lib:savePreset',
  'ports:next', 'plan:build', 'plan:file', 'dialog:folder', 'shell:open',
  'run:start', 'run:retry', 'run:skip', 'run:deleteFolder', 'harvest:scan', 'harvest:save',
]);

contextBridge.exposeInMainWorld('api', {
  async call(channel, ...args) {
    if (!CHANNELS.has(channel)) throw new Error(`Blocked channel ${channel}`);
    const r = await ipcRenderer.invoke(channel, ...args);
    if (!r.ok) { const e = new Error(r.error); e.code = r.code; throw e; }
    return r.value;
  },
  onRun(cb) { ipcRenderer.on('run:event', (_e, ev) => cb(ev)); },
});
