import { ipcMain, dialog, nativeImage } from 'electron';
import fs from 'node:fs/promises';
import { databaseService } from '../services/database.service';
import { hotkeyService } from '../services/hotkey.service';
import { startupService } from '../services/startup.service';
import { panelService } from '../services/panel.service';
import { withResult } from './result';
import type { HotkeyStatus, Settings } from '../../src/types';

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:choose-image', async () => {
    if (panelService.choosingImage) return { ok: false, error: 'An image picker is already open.' };
    panelService.choosingImage = true;
    try {
      const win = panelService.browserWindow;
      if (!win) throw new Error('Panel is unavailable');
      const result = await dialog.showOpenDialog(win, {
        title: 'Choose background image', properties: ['openFile'],
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }],
      });
      if (result.canceled || !result.filePaths[0]) return { ok: true, data: null };
      const file = result.filePaths[0];
      if ((await fs.stat(file)).size > 20 * 1024 * 1024) throw new Error('Choose an image smaller than 20 MB.');
      let image = nativeImage.createFromBuffer(await fs.readFile(file));
      if (image.isEmpty()) throw new Error('This image could not be opened.');
      const size = image.getSize();
      if (Math.max(size.width, size.height) > 1600) {
        image = image.resize(size.width > size.height ? { width: 1600 } : { height: 1600 });
      }
      return { ok: true, data: image.toDataURL() };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Image could not be opened.' };
    } finally {
      panelService.choosingImage = false;
      panelService.browserWindow?.focus();
    }
  });
  ipcMain.handle('settings:panel-position', (_event, action: unknown) =>
    withResult<Settings>(() => {
      if (action !== 'fix' && action !== 'reset') throw new Error('Invalid position action');
      const settings = action === 'fix' ? panelService.fixPosition() : panelService.resetPosition();
      panelService.send('settings:changed', settings);
      return settings;
    }),
  );
  ipcMain.handle('settings:get', () => withResult<Settings>(() => databaseService.getSettings()));

  ipcMain.handle('settings:update', (_event, patch: unknown) =>
    withResult<Settings>(() => {
      const clean = sanitize(patch);
      if ('persistPanelPosition' in clean) {
        clean.panelPosition = clean.persistPanelPosition ? panelService.positionToPersist() : null;
      }
      const settings = databaseService.updateSettings(clean);
      panelService.applySettings(settings);

      if ('startWithWindows' in clean) startupService.apply(settings.startWithWindows);
      if ('hotkeySave' in clean || 'hotkeyPanel' in clean) hotkeyService.reregister(settings);
      if ('maxSnippets' in clean) {
        databaseService.enforceLimit();
        panelService.send('snippets:changed');
      }

      panelService.send('settings:changed', settings);
      return settings;
    }),
  );

  ipcMain.handle('settings:hotkey-status', () =>
    withResult<HotkeyStatus>(() => hotkeyService.getStatus()),
  );
}

/** Only known keys with the right shape ever reach storage. */
function sanitize(patch: unknown): Partial<Settings> {
  if (typeof patch !== 'object' || patch === null) return {};
  const input = patch as Record<string, unknown>;
  const out: Partial<Settings> = {};

  for (const key of ['allowPanelMove', 'rememberPanelPosition', 'persistPanelPosition'] as const) {
    if (typeof input[key] === 'boolean') out[key] = input[key];
  }
  // Coordinates can only be saved from the actual native window, never from renderer input.
  if (input.themeMode === 'color' || input.themeMode === 'image') out.themeMode = input.themeMode;
  for (const key of ['backgroundColor', 'textColor'] as const) {
    if (typeof input[key] === 'string' && /^#[0-9a-f]{6}$/i.test(input[key])) out[key] = input[key];
  }
  if (typeof input.imageOpacity === 'number' && Number.isFinite(input.imageOpacity)) {
    out.imageOpacity = Math.min(1, Math.max(0, input.imageOpacity));
  }
  if (typeof input.backgroundImage === 'string' && (input.backgroundImage === '' ||
    (input.backgroundImage.length <= 20 * 1024 * 1024 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(input.backgroundImage)))) {
    out.backgroundImage = input.backgroundImage;
  }
  if (typeof input.startWithWindows === 'boolean') out.startWithWindows = input.startWithWindows;
  if (typeof input.closePanelAfterCopy === 'boolean')
    out.closePanelAfterCopy = input.closePanelAfterCopy;
  if (
    typeof input.maxSnippets === 'number' &&
    [500, 1000, 5000, 0].includes(input.maxSnippets)
  ) {
    out.maxSnippets = input.maxSnippets as Settings['maxSnippets'];
  }
  if (isAccelerator(input.hotkeySave)) out.hotkeySave = input.hotkeySave;
  if (isAccelerator(input.hotkeyPanel)) out.hotkeyPanel = input.hotkeyPanel;

  return out;
}

function isAccelerator(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9+]+$/.test(value) && value.length <= 40;
}
