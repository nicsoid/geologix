const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File dialogs
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  
  // Menu actions
  onExportLogs: (callback) => ipcRenderer.on('export-logs', callback),
  onImportLogs: (callback) => ipcRenderer.on('import-logs', callback),
  onNavigateToday: (callback) => ipcRenderer.on('navigate-today', callback),
  onToggleCalendar: (callback) => ipcRenderer.on('toggle-calendar', callback),
  
  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
  
  // Platform info
  platform: process.platform,
  
  // App version
  getVersion: () => ipcRenderer.invoke('get-app-version')
});
