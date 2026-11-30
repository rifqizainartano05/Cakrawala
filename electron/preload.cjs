const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('cakrawalaDesktop', {
  isDesktop: true,
  platform: process.platform,
});
