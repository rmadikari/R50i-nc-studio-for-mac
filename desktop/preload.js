const { contextBridge, ipcRenderer } = require('electron');
const call = name => (...args) => ipcRenderer.invoke(name, ...args);
contextBridge.exposeInMainWorld('api', {
  models: call('models'), connect: call('connect'), set: call('set'), bluetooth: call('bluetooth'),
});
