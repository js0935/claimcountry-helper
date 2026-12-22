// 極簡 preload：只提供版本資訊給頁面（助手腳本本身不需要任何 Electron API）
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ccApp', {
  version: process.env.npm_package_version || '',
  platform: process.platform,
});
