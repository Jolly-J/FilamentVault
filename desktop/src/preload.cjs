/**
 * 文件职责：Electron 安全预加载脚本，通过 contextBridge 向前端暴露受限白名单桌面能力与自更新桥接。
 * 所属模块：desktop/src
 * 依赖边界：仅依赖 Electron contextBridge 与 ipcRenderer；严禁向渲染层暴露任意 Node API。
 */
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const handler = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, handler);
  return () => {
    ipcRenderer.removeListener(channel, handler);
  };
}

contextBridge.exposeInMainWorld('filamentDesktop', {
  getMeta: () => ipcRenderer.invoke('desktop:get-meta'),
  openDataDir: () => ipcRenderer.invoke('desktop:open-data-dir'),
  openGuidePdf: () => ipcRenderer.invoke('desktop:open-guide-pdf'),
  openExternal: (url) => ipcRenderer.invoke('desktop:open-external', url),
  updater: {
    getState: () => ipcRenderer.invoke('updater:get-state'),
    check: (options) => ipcRenderer.invoke('updater:check', options ?? {}),
    download: () => ipcRenderer.invoke('updater:download'),
    cancelDownload: () => ipcRenderer.invoke('updater:cancel-download'),
    installAndRestart: () => ipcRenderer.invoke('updater:install-and-restart'),
    openDownloadDir: () => ipcRenderer.invoke('updater:open-download-dir'),
    onStateChange: (callback) => subscribe('updater:state', callback),
  },
  onNavigate: (callback) => subscribe('desktop:navigate', callback),
});
