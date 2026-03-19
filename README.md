# file-tools-gui

> A dark, terminal-styled Electron desktop app that wraps `rename-files` and `move-files-up` into a clean GUI — with live previews, color-coded logs, and collision detection.

![Electron](https://img.shields.io/badge/Electron-29-47848F?style=flat&logo=electron) ![Node](https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=node.js) ![License](https://img.shields.io/badge/license-MIT-blue)

---

## Features

### Rename Files tab
- Browse or paste a directory path
- **Preview** every rename before committing — shows original → new name side by side
- Files already carrying the prefix are flagged as "already prefixed" and skipped automatically
- **Recursive mode** — descends into subdirectories, using each sub-folder's own name as the prefix
- Color-coded run log (green = renamed, yellow = skipped, red = error)

### Move Files Up tab
- Browse or paste a source directory
- **Preview** all moves with destination paths — collision files are highlighted with a yellow badge
- Collisions are auto-resolved (`file_1.ext`, `file_2.ext`, …) rather than overwriting
- **Recursive mode** — also pulls files from subdirectories
- **Delete empty directory** option — removes the source folder after moving if it ends up empty
- Color-coded run log

### General
- Custom frameless window with macOS-style traffic light controls
- Persistent session counters in the status bar (Renamed / Moved / Errors)
- Zero external UI dependencies — pure HTML/CSS/JS frontend, all file logic runs in the main process via IPC

---

## Requirements

- [Node.js](https://nodejs.org/) 18+
- npm 9+

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Launch the app
npm start
```

---

## Build a Distributable

```bash
# Package for your current platform
npm run dist
```

Output is written to the `dist/` folder:

| Platform | Output |
|----------|--------|
| Windows  | NSIS installer (`.exe`) |
| macOS    | Disk image (`.dmg`) |
| Linux    | AppImage |

> **Icons:** Place your icon files at `assets/icon.ico` (Windows), `assets/icon.icns` (macOS), and `assets/icon.png` (Linux) before building. Without them, Electron will use its default icon.

---

## How It Works

```
index.html  (renderer)
    │
    │  contextBridge (preload.js)
    ▼
main.js  (main process)
    ├── pick-dir       → dialog.showOpenDialog()
    ├── preview-rename → reads directory, returns { from, to, skip }[]
    ├── run-rename     → renames files, returns log[]
    ├── preview-move   → reads directory, returns { from, to, collision }[]
    └── run-move       → moves files, returns log[]
```

All file system operations run in the Electron main process. The renderer has no direct Node.js access — it communicates only through the `contextBridge` API defined in `preload.js`.

---

## Project Structure

```
file-tools-gui/
├── main.js        # Electron main process — window, IPC handlers, file logic
├── preload.js     # contextBridge — exposes safe API to renderer
├── index.html     # Full GUI (HTML + CSS + JS, single file)
└── package.json   # Dependencies and electron-builder config
```

---

## Related Projects

- [`rename-files`](../rename-files.js) — the original CLI tool this GUI wraps
- [`move-files-up`](../move-files-up.js) — the original CLI tool this GUI wraps

---

## License

MIT
