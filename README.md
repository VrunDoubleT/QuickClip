# QuickClip

A fast, local-first clipboard snippet manager for Windows.

```
Ctrl + C  →  Ctrl + Shift + S      save what you just copied
Ctrl + Shift + Space  →  click     copy it back
```

No titles, no tags, no folders, no confirmation dialogs, no account.

## Download and use

Open this repository's **Releases** section and download **QuickClip Setup `<version>`.exe** or **QuickClip-Portable.exe** from a published release. If no release has been published yet, follow the release guide below to build one. End users do not need Node.js. QuickClip starts in the system tray; press `Ctrl + Shift + Space` to open it.

- [User guide](docs/USER_GUIDE.md) — installation, shortcuts, themes, position settings, backups and updates.
- [GitHub publishing guide](docs/RELEASING.md) — upload source, build Windows downloads, test and publish a release.
- [Release notes for 1.0.0](docs/RELEASE_NOTES_1.0.0.md) — description to use when creating the first release.

## Features

- **Save with one hotkey.** `Ctrl + Shift + S` stores the current clipboard. No window opens, nothing is asked. Works from any focused app — VS Code, Chrome, a terminal, DBeaver, Postman.
- **Quick panel.** `Ctrl + Shift + Space` slides a 420px panel onto the right edge of the screen, above whatever you were doing. Press it again, press `Escape`, or click away to hide it.
- **Click to copy.** One click puts the full original content back on the clipboard. Long snippets show a 6-line preview, but copying always takes the whole thing — whitespace, indentation and line breaks untouched.
- **Realtime local search.** Type in the panel; results filter as you go. No network, ever.
- **Keyboard first.** Arrows move, `Enter` copies, `Delete` deletes (with a 5-second undo), `Ctrl + F` jumps to search.
- **Clear all.** Settings → Storage wipes the store. Single-snippet delete has an Undo; this one asks for a second click within three seconds instead, since it is not reversible.
- **Panel position.** Settings → Panel position lets you enable title-bar dragging, independently keep the last dragged position when reopening and save it after quitting, fix the current location, or reset to the original right-edge behavior.
- **Lives in the tray.** Closing the panel does not quit the app. Optionally starts with Windows.
- **Appearance.** Settings → Appearance offers six color presets (Midnight, Light, Ocean, Amethyst, Slate and Charcoal), custom background/text colors, and a local image background with adjustable opacity. Images are centered and scaled to cover the panel without distortion (edges may crop). Imported images are stored in the local database, so moving the source file does not break the background. PNG, JPEG, WebP and BMP up to 20 MB are supported; large images are resized to 1,600 pixels.
- **Local only.** SQLite on your machine. No sync, no telemetry, no logging of clipboard content.

## Tech stack

| Layer | Choice |
| --- | --- |
| Shell | Electron 33 |
| UI | React 18 + TypeScript (strict) |
| Bundler | Vite 6 + `vite-plugin-electron` |
| State | Zustand |
| Storage | SQLite via `better-sqlite3` |
| Styling | TailwindCSS |
| Icons | Lucide |
| Packaging | electron-builder (NSIS + portable) |

## Architecture

```
Electron main process        native APIs only: clipboard, hotkeys, tray, SQLite
        │
     preload.ts              contextBridge → window.quickClip (nothing else)
        │
     IPC channels            clipboard:save, snippet:*, settings:*, app:*
        │
   React renderer            no Node access, no direct Electron access
```

- `electron/services/` — one responsibility each: `database`, `clipboard`, `hotkey`, `tray`, `startup`, `panel`.
- `electron/ipc/` — thin handlers that validate input and wrap results in a `Result<T>` envelope, so a storage failure becomes an error state instead of an unhandled rejection.
- `src/` — React only. Features are split into `snippets`, `search`, `settings`.
- `src/types/index.ts` — the single IPC contract, imported by both sides.

## Install development dependencies

Use Node.js 22.13+ in the 22.x series for the Windows release workflow. Install dependencies on the platform you will build on; do not copy `node_modules` between Windows and Linux.

```bash
npm ci
```

The `postinstall` step runs `electron-builder install-app-deps`, which rebuilds `better-sqlite3` against the bundled Electron ABI. Building the native module needs the Visual Studio Build Tools (C++ workload) if no prebuilt binary matches your setup.

## Development

```bash
npm run dev
```

Starts Vite, builds the main and preload bundles, and launches Electron. React hot-reloads. Renderer DevTools: `Ctrl + Shift + I` while the panel is focused. Main-process debugging: attach to the `--inspect` port Electron prints, or run `npm run dev -- --inspect`.

## Build

```bash
npm run build
```

Type-checks the whole project, builds the React bundle into `dist/`, and the Electron main and preload bundles into `dist-electron/`.

## Windows installer

```bash
npm run dist
```

Run this on Windows. The command runs tests and the production build, creates both executables and writes SHA-256 checksums. Automatic publishing is disabled. Alternatively, push a matching version tag (for example `v1.0.0`) or run **Build Windows** manually in GitHub Actions to obtain the Windows build artifact. Test the packaged app before attaching the files to a Release. See the [publishing guide](docs/RELEASING.md).

## Output

```
dist-release/QuickClip Setup 1.0.0.exe     NSIS installer
dist-release/QuickClip-Portable.exe        portable, no install
dist-release/SHA256SUMS.txt                 checksums for both executables
```

The installer creates Start Menu and (optionally) desktop shortcuts, lets you choose the install location, and registers a proper uninstaller. It targets Windows 10 and 11, x64.

## Global hotkeys

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + S` | Save the current clipboard |
| `Ctrl + Shift + Space` | Show or hide the panel |

Both are configurable in Settings. If another application already owns a shortcut, QuickClip does not crash — it shows a notification and marks the shortcut red in Settings so you can pick another.

Inside the panel: `Escape` hides, `Ctrl + F` focuses search, `↑`/`↓` move the selection, `Enter` copies, `Delete` removes.

## Database location

`app.getPath("userData")`, which on Windows is:

```
%APPDATA%\QuickClip\quickclip.db
```

Never in the project folder and never in Program Files, so snippets survive app restarts, Windows restarts, and updates. The portable build instead keeps its data in `QuickClip-Data\` beside the executable, so the whole thing travels on a USB stick.

Schema:

| Column | |
| --- | --- |
| `id` | UUID |
| `content` | original text, `UNIQUE` |
| `created_at` | sort key — newest first |
| `updated_at` | |
| `last_used_at` | set when a snippet is copied |

**Duplicates.** `content` has a unique index. Saving something already stored does not create a second row: the existing row's `created_at` is refreshed so it jumps back to the top. Predictable, and the list never fills with copies of `npm run dev`.

**Limit.** Settings caps the store at 500 / 1,000 / 5,000 snippets or unlimited. Past the cap, the oldest rows are dropped on save.

## Windows startup

Settings → **Start with Windows**. It calls `app.setLoginItemSettings({ openAtLogin, openAsHidden: true, args: ['--hidden'] })`. At login QuickClip starts in the background with the tray icon and the hotkeys live — the panel does not pop up.

## Security

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox` off only so the preload can use the `contextBridge`.
- The renderer sees exactly one object, `window.quickClip`, with the methods listed in `src/types/index.ts`. No `require`, `process`, `fs` or `child_process`.
- A strict Content-Security-Policy response header in packaged builds; external navigation is blocked and `window.open` is denied.
- IPC payloads are validated in the main process before they touch storage.

Clipboard content often holds passwords, API keys and tokens. QuickClip therefore makes **no network requests at all**, writes clipboard content only to the local SQLite file, and never writes it to a console or log — including in error messages, which carry only the failure reason.

## Not in this version

Auto-update, cloud sync, accounts, tags, folders, rich text, analytics.

## Checks

`npm test` (Node.js 22.13+ or 24 recommended) runs regression checks for themes, settings save failures, and stale search responses. `npm run build` checks TypeScript and creates production bundles. Windows tray, global hotkeys, startup, native image picker and installer behavior still require a Windows smoke test.

## Panel position

By default, the panel is locked and opens at the right edge of the display nearest the cursor.
To keep it on the left, open Settings → Panel position, enable **Allow movement**, drag the title bar to the left, then click **Fix at current position**. This saves the current location, enables both memory options and disables movement. Both the hotkey and tray use that location, including after quitting and restarting.

While movement is enabled, the two memory options are independent:

- **Keep position when reopening** keeps the last dragged location when the hotkey or tray opens the panel again. Off returns it to the default right edge.
- **Save position after quitting** saves the last dragged location in SQLite for the first opening of the next session. Off clears the saved location but preserves the current session's location. Enabling it again saves the last drag from this session.

**Reset to default position** clears the saved location, disables movement and immediately restores the default right edge. Positions are constrained to the available work area on opening, so removing a monitor or changing display resolution cannot leave the panel inaccessible.

## License

[MIT](LICENSE), matching the license declared in package.json.
