const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('remoteBridge', {
  pushState: (s) => ipcRenderer.send('remote:state', s),
  reply: (r) => ipcRenderer.send('remote:reply', r),
  onCommand: (cb) => {
    const h = (_e, c) => cb(c);
    ipcRenderer.on('remote:cmd', h);
    return () => ipcRenderer.removeListener('remote:cmd', h);
  },
  getInfo: () => ipcRenderer.invoke('remote:info'),
  newPairCode: () => ipcRenderer.invoke('remote:pair-code'),
  listDevices: () => ipcRenderer.invoke('remote:devices'),
  revokeDevice: (id) => ipcRenderer.invoke('remote:revoke', id),
});

contextBridge.exposeInMainWorld('licenseBridge', {
  status: () => ipcRenderer.invoke('license:status'),
  activate: (username, password) => ipcRenderer.invoke('license:activate', username, password),
  refresh: () => ipcRenderer.invoke('license:refresh'),
  logout: () => ipcRenderer.invoke('license:logout'),
  onChange: (cb) => {
    const h = (_e, s) => cb(s);
    ipcRenderer.on('license:changed', h);
    return () => ipcRenderer.removeListener('license:changed', h);
  },
});

contextBridge.exposeInMainWorld('updateBridge', {
  status: () => ipcRenderer.invoke('update:status'),
  check: () => ipcRenderer.invoke('update:check'),
  install: () => ipcRenderer.invoke('update:install'),
  onChange: (cb) => {
    const h = (_e, s) => cb(s);
    ipcRenderer.on('update:changed', h);
    return () => ipcRenderer.removeListener('update:changed', h);
  },
});

contextBridge.exposeInMainWorld('appBridge', {
  // بعد از alert/confirm فوکوس صفحه‌کلید را به پنجره برمی‌گرداند (باگ Electron روی ویندوز)
  refocus: () => ipcRenderer.send('app:refocus'),
  // تمام‌صفحه
  toggleFullscreen: () => ipcRenderer.send('app:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('app:is-fullscreen'),
  onFullscreenChange: (cb) => {
    const h = (_e, v) => cb(!!v);
    ipcRenderer.on('app:fullscreen', h);
    return () => ipcRenderer.removeListener('app:fullscreen', h);
  },
});
