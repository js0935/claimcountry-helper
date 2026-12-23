// AC3：小工具視窗 preload（雙擊開主視窗、右鍵選單）
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ccWidget', {
  showMain: () => ipcRenderer.send('widget:show-main'),
  toggleRun: () => ipcRenderer.send('widget:toggle-run'),
  hide: () => ipcRenderer.send('widget:hide'),
});
