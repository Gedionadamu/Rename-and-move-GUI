const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  pickDirectory: ()       => ipcRenderer.invoke('pick-directory'),
  renameFiles:  (opts)    => ipcRenderer.invoke('rename-files', opts),
  moveFilesUp:  (opts)    => ipcRenderer.invoke('move-files-up', opts),
  winClose:     ()        => ipcRenderer.send('win-close'),
  winMinimize:  ()        => ipcRenderer.send('win-minimize'),
  winMaximize:  ()        => ipcRenderer.send('win-maximize'),
});
