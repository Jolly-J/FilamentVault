/**
 * 文件职责：Electron 桌面客户端主进程入口，负责单实例锁、窗口管理、原生菜单与内置 Go 后端生命周期协同。
 * 所属模块：desktop/src
 * 依赖边界：仅编排窗口与 sidecar.cjs，所有界面与业务均由内置 Go 服务提供。
 */
const { app, BrowserWindow, dialog, Menu, screen, shell } = require('electron');
const path = require('node:path');
const { startBackendSidecar, stopBackendSidecar } = require('./sidecar.cjs');

let mainWindow = null;
let runtimeDataDir = '';
let runtimeUrl = '';
let isQuitting = false;

// 保持应用数据目录名稳定，确保跨语言与升级不丢失现有 SQLite 数据库
app.setName('耗材库');

const isZhLocale = () => (app.getLocale() || '').toLowerCase().startsWith('zh');

const hasSingleLock = app.requestSingleInstanceLock();
if (!hasSingleLock) {
  app.quit();
}

function buildAppMenu() {
  const isMac = process.platform === 'darwin';
  const zh = isZhLocale();
  const appLabel = zh ? '耗材库' : 'FilamentVault';
  const template = [
    ...(isMac
      ? [
          {
            label: appLabel,
            submenu: [
              { label: zh ? '关于 耗材库' : 'About FilamentVault', role: 'about' },
              { type: 'separator' },
              {
                label: zh ? '打开数据目录' : 'Open Data Folder',
                click: () => {
                  if (runtimeDataDir) void shell.openPath(runtimeDataDir);
                },
              },
              { type: 'separator' },
              { label: zh ? '隐藏 耗材库' : 'Hide FilamentVault', role: 'hide' },
              { label: zh ? '隐藏其他' : 'Hide Others', role: 'hideOthers' },
              { label: zh ? '全部显示' : 'Show All', role: 'unhide' },
              { type: 'separator' },
              { label: zh ? '退出 耗材库' : 'Quit FilamentVault', role: 'quit' },
            ],
          },
        ]
      : [
          {
            label: zh ? '文件' : 'File',
            submenu: [
              {
                label: zh ? '打开数据目录' : 'Open Data Folder',
                click: () => {
                  if (runtimeDataDir) void shell.openPath(runtimeDataDir);
                },
              },
              { type: 'separator' },
              { label: zh ? '退出' : 'Quit', role: 'quit' },
            ],
          },
        ]),
    {
      label: zh ? '编辑' : 'Edit',
      submenu: [
        { label: zh ? '撤销' : 'Undo', role: 'undo' },
        { label: zh ? '重做' : 'Redo', role: 'redo' },
        { type: 'separator' },
        { label: zh ? '剪切' : 'Cut', role: 'cut' },
        { label: zh ? '复制' : 'Copy', role: 'copy' },
        { label: zh ? '粘贴' : 'Paste', role: 'paste' },
        { label: zh ? '全选' : 'Select All', role: 'selectAll' },
      ],
    },
    {
      label: zh ? '视图' : 'View',
      submenu: [
        { label: zh ? '重新加载' : 'Reload', role: 'reload' },
        { label: zh ? '强制重新加载' : 'Force Reload', role: 'forceReload' },
        { type: 'separator' },
        { label: zh ? '实际大小' : 'Actual Size', role: 'resetZoom' },
        { label: zh ? '放大' : 'Zoom In', role: 'zoomIn' },
        { label: zh ? '缩小' : 'Zoom Out', role: 'zoomOut' },
        { type: 'separator' },
        { label: zh ? '切换全屏' : 'Toggle Full Screen', role: 'togglefullscreen' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow(targetUrl) {
  const isMac = process.platform === 'darwin';
  const zh = isZhLocale();
  const { workAreaSize } = screen.getPrimaryDisplay();
  // 按当前主屏幕可用工作区比例计算默认窗口尺寸，兼顾桌面窗口化舒展感与小屏笔记本不溢出
  const width = Math.min(1380, Math.max(1120, Math.round(workAreaSize.width * 0.88)));
  const height = Math.min(860, Math.max(700, Math.round(workAreaSize.height * 0.86)));

  const win = new BrowserWindow({
    width,
    height,
    minWidth: 1024,
    minHeight: 640,
    center: true,
    title: zh ? '耗材库' : 'FilamentVault',
    backgroundColor: '#F3F5F7',
    show: false,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    // macOS 下隐藏独立系统标题栏，仅保留原生红黄绿三键嵌入左侧边栏卡片左上角；Windows 端保持原生标题栏
    ...(isMac
      ? {
          titleBarStyle: 'hidden',
          trafficLightPosition: { x: 32, y: 30 },
        }
      : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // 所有新开外部链接交由系统默认浏览器打开，避免在客户端内跳出应用
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  void win.loadURL(targetUrl);
  mainWindow = win;
}

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(async () => {
  buildAppMenu();
  try {
    const info = await startBackendSidecar();
    runtimeUrl = info.url;
    runtimeDataDir = info.dataDir;
    createMainWindow(runtimeUrl);
  } catch (err) {
    const zh = isZhLocale();
    dialog.showErrorBox(
      zh ? '耗材库启动失败' : 'FilamentVault Failed to Start',
      err instanceof Error
        ? err.message
        : zh
          ? '无法启动本地耗材库服务，请尝试重新打开。'
          : 'Unable to start the local FilamentVault backend service.',
    );
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && runtimeUrl) {
    createMainWindow(runtimeUrl);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', (event) => {
  if (isQuitting) return;
  event.preventDefault();
  isQuitting = true;
  void stopBackendSidecar().finally(() => {
    app.quit();
  });
});
