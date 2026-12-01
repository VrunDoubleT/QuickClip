import { app, BrowserWindow, dialog, session } from 'electron';
import path from 'node:path';
import { databaseService } from './services/database.service';
import { clipboardService } from './services/clipboard.service';
import { hotkeyService } from './services/hotkey.service';
import { panelService } from './services/panel.service';
import { trayService } from './services/tray.service';
import { startupService } from './services/startup.service';
import { registerClipboardIpc } from './ipc/clipboard.ipc';
import { registerSnippetIpc } from './ipc/snippet.ipc';
import { registerSettingsIpc } from './ipc/settings.ipc';
import { registerAppIpc } from './ipc/app.ipc';

// Portable build: keep the database beside the executable instead of %APPDATA%.
const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
if (portableDir) {
  app.setPath('userData', path.join(portableDir, 'QuickClip-Data'));
}

// One instance only — a second launch just reveals the panel.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => panelService.show());
  void bootstrap();
}

async function bootstrap(): Promise<void> {
  app.setAppUserModelId('com.vrun.quickclip');
  await app.whenReady();
  applyContentSecurityPolicy();

  try {
    databaseService.init();
  } catch (error) {
    databaseService.markError(
      error instanceof Error ? error.message : 'Storage could not be opened',
    );
    dialog.showErrorBox(
      'QuickClip storage problem',
      'Snippet storage could not be opened, so snippets cannot be saved this session. Check that %APPDATA%\\QuickClip is writable and restart QuickClip.',
    );
  }

  registerClipboardIpc();
  registerSnippetIpc();
  registerSettingsIpc();
  registerAppIpc();

  panelService.create();

  const settings = databaseService.getSettings();
  startupService.apply(settings.startWithWindows);

  hotkeyService.register(settings, {
    onSave: handleSaveClipboard,
    onTogglePanel: () => panelService.toggle(),
  });

  trayService.create({
    onOpen: () => panelService.show(),
    onSaveClipboard: handleSaveClipboard,
    onSettings: () => {
      panelService.show();
      panelService.send('panel:open-settings');
    },
    onQuit: () => {
      globalThis.__quickclipQuitting = true;
      app.quit();
    },
  });

  // Whether launched by hand or by Windows at login, QuickClip starts in the
  // background. The tray icon is the only thing that appears on first run.

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) panelService.create();
  });
}

/**
 * Locks the renderer down in packaged builds. Applied as a header rather than a
 * meta tag so the Vite dev server's inline HMR script still works in dev.
 */
function applyContentSecurityPolicy(): void {
  if (!app.isPackaged) return;
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'",
        ],
      },
    });
  });
}

function handleSaveClipboard(): void {
  try {
    const result = clipboardService.saveCurrent();
    if (result.outcome !== 'skipped-empty') panelService.send('snippets:changed');
  } catch {
    // Storage is down; the panel shows the error state. Never crash the hotkey.
  }
}

// Closing the panel must not quit the app — QuickClip lives in the tray.
app.on('window-all-closed', () => {
  /* keep running */
});

app.on('before-quit', () => {
  globalThis.__quickclipQuitting = true;
});

app.on('will-quit', () => {
  hotkeyService.unregisterAll();
  trayService.destroy();
  databaseService.close();
});
