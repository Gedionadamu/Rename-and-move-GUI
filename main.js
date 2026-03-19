const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs   = require('fs');

function createWindow() {
  const win = new BrowserWindow({
    width: 820,
    height: 700,
    minWidth: 640,
    minHeight: 560,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0d0f14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile('index.html');
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

// ── IPC: pick directory ───────────────────────────────────────────────────────
ipcMain.handle('pick-directory', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});

// ── IPC: window controls ──────────────────────────────────────────────────────
ipcMain.on('win-close',    () => BrowserWindow.getFocusedWindow()?.close());
ipcMain.on('win-minimize', () => BrowserWindow.getFocusedWindow()?.minimize());
ipcMain.on('win-maximize', () => {
  const w = BrowserWindow.getFocusedWindow();
  w?.isMaximized() ? w.unmaximize() : w.maximize();
});

// ── IPC: rename-files ─────────────────────────────────────────────────────────
ipcMain.handle('rename-files', async (_, { dirPath, recursive, dryRun }) => {
  const log = [];
  let renamed = 0, skipped = 0, errors = 0;

  function renameIn(dir) {
    const dirName = path.basename(dir);
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); }
    catch (e) { log.push({ type: 'error', msg: `Cannot read directory: ${dir}` }); return; }

    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (recursive) renameIn(full);
        continue;
      }
      if (!entry.isFile()) continue;

      const prefix = `${dirName}_`;
      if (entry.name.startsWith(prefix)) {
        log.push({ type: 'skip', msg: `Already prefixed: ${entry.name}` });
        skipped++;
        continue;
      }

      const newName = `${prefix}${entry.name}`;
      const newPath = path.join(dir, newName);

      if (fs.existsSync(newPath)) {
        log.push({ type: 'warn', msg: `Collision — skipped: ${newName}` });
        skipped++;
        continue;
      }

      if (dryRun) {
        log.push({ type: 'preview', msg: `${entry.name}  →  ${newName}` });
        renamed++;
      } else {
        try {
          fs.renameSync(full, newPath);
          log.push({ type: 'success', msg: `${entry.name}  →  ${newName}` });
          renamed++;
        } catch (e) {
          log.push({ type: 'error', msg: `Failed: ${entry.name} — ${e.message}` });
          errors++;
        }
      }
    }
  }

  renameIn(dirPath);
  return { log, renamed, skipped, errors };
});

// ── IPC: move-files-up ────────────────────────────────────────────────────────
ipcMain.handle('move-files-up', async (_, { dirPath, recursive, dryRun, deleteEmpty }) => {
  const log = [];
  let moved = 0, skipped = 0, errors = 0;

  const parentDir = path.dirname(dirPath);

  if (parentDir === dirPath) {
    return { log: [{ type: 'error', msg: 'Already at filesystem root.' }], moved: 0, skipped: 0, errors: 1 };
  }

  function safeDestPath(destDir, fileName) {
    let dest = path.join(destDir, fileName);
    if (!fs.existsSync(dest)) return dest;
    const ext  = path.extname(fileName);
    const base = path.basename(fileName, ext);
    let n = 1;
    do { dest = path.join(destDir, `${base}_${n}${ext}`); n++; } while (fs.existsSync(dest));
    return dest;
  }

  function isEmpty(dir) {
    try { return fs.readdirSync(dir).length === 0; } catch { return false; }
  }

  function moveIn(srcDir, destDir) {
    let entries;
    try { entries = fs.readdirSync(srcDir, { withFileTypes: true }); }
    catch (e) { log.push({ type: 'error', msg: `Cannot read: ${srcDir}` }); return; }

    for (const entry of entries) {
      const full = path.join(srcDir, entry.name);
      if (entry.isDirectory()) {
        if (recursive) moveIn(full, destDir);
        continue;
      }
      if (!entry.isFile()) continue;

      const dest    = safeDestPath(destDir, entry.name);
      const renamed = path.basename(dest) !== entry.name;
      const label   = renamed ? `  ⚠ renamed to avoid collision` : '';

      if (dryRun) {
        log.push({ type: 'preview', msg: `${entry.name}  →  ${path.basename(dest)}${label}` });
        moved++;
      } else {
        try {
          try { fs.renameSync(full, dest); }
          catch { fs.copyFileSync(full, dest); fs.unlinkSync(full); }
          log.push({ type: 'success', msg: `${entry.name}  →  ${path.basename(dest)}${label}` });
          moved++;
        } catch (e) {
          log.push({ type: 'error', msg: `Failed: ${entry.name} — ${e.message}` });
          errors++;
        }
      }
    }

    if (deleteEmpty && !dryRun && isEmpty(srcDir)) {
      try {
        fs.rmdirSync(srcDir);
        log.push({ type: 'info', msg: `Removed empty directory: ${srcDir}` });
      } catch (e) {
        log.push({ type: 'warn', msg: `Could not remove dir: ${e.message}` });
      }
    }
  }

  moveIn(dirPath, parentDir);
  return { log, moved, skipped, errors };
});
