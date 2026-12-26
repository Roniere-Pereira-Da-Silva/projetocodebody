const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Banco de Dados
  dbGet: (key) => ipcRenderer.invoke('db:get', key),
  dbSet: (key, value) => ipcRenderer.invoke('db:set', key, value),
  
  // App Management
  backup: () => ipcRenderer.invoke('app:backup'),
  restore: () => ipcRenderer.invoke('app:restore'),
  getInfo: () => ipcRenderer.invoke('app:info'),
  
  // Events
  send: (channel, data) => {
    ipcRenderer.send(channel, data);
  },
  on: (channel, func) => {
    ipcRenderer.on(channel, (event, ...args) => func(...args));
  }
});