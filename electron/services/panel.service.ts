import { BrowserWindow, screen } from 'electron';
import path from 'node:path';

import { databaseService } from './database.service';
import { panelBounds } from './panel-position';
import { DEFAULT_SETTINGS, type PanelPosition, type Settings } from '../../src/types';

/**
 * Owns the single quick panel window. The window is created once at startup and
 * then only shown/hidden, so opening it is instant.
 */
class PanelService {
  private window: BrowserWindow | null = null;
  private ignoreNextBlur = false;
  choosingImage = false;
  private settings: Settings = DEFAULT_SETTINGS;
  private sessionPosition: PanelPosition | null = null;
  private programmaticPosition: PanelPosition | null = null;
  private firstShow = true;

  create(): BrowserWindow {
    this.settings = databaseService.getSettings();
    this.sessionPosition = this.settings.persistPanelPosition ? this.settings.panelPosition : null;
    this.firstShow = true;
    const bounds = this.targetBounds(this.sessionPosition);
    this.programmaticPosition = { x: bounds.x, y: bounds.y };

    const win = new BrowserWindow({
      ...bounds,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      resizable: false,
      movable: this.settings.allowPanelMove,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        webSecurity: true,
        devTools: !!process.env.VITE_DEV_SERVER_URL,
      },
    });

    win.setAlwaysOnTop(true, 'screen-saver');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    if (process.env.VITE_DEV_SERVER_URL) {
      void win.loadURL(process.env.VITE_DEV_SERVER_URL);
    } else {
      void win.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    // Closing the panel must never end the app; the tray keeps it alive.
    win.on('close', (event) => {
      if (!globalThis.__quickclipQuitting) {
        event.preventDefault();
        win.hide();
      }
    });

    // Windows emits moved after the user finishes dragging, avoiding writes on every pixel.
    win.on('moved', () => this.recordPosition());

    // Click outside the panel hides it.
    win.on('blur', () => {
      if (this.choosingImage) return;
      if (this.ignoreNextBlur) {
        this.ignoreNextBlur = false;
        return;
      }
      if (!win.webContents.isDevToolsFocused()) win.hide();
    });

    // No in-app navigation, no external content.
    win.webContents.setWindowOpenHandler(() => {
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (event) => event.preventDefault());

    this.window = win;
    return win;
  }

  private targetBounds(position: PanelPosition | null = null) {
    const display = screen.getDisplayNearestPoint(position ?? screen.getCursorScreenPoint());
    return panelBounds(display.workArea, position);
  }

  private place(position: PanelPosition | null): void {
    const bounds = this.targetBounds(position);
    this.programmaticPosition = { x: bounds.x, y: bounds.y };
    this.window?.setBounds(bounds);
  }

  private recordPosition(): void {
    if (!this.window || !this.settings.allowPanelMove) return;
    const { x, y } = this.window.getBounds();
    if (this.programmaticPosition?.x === x && this.programmaticPosition.y === y) return;
    this.programmaticPosition = null;
    this.sessionPosition = { x, y };
    if (this.settings.persistPanelPosition) {
      try {
        this.settings = databaseService.updateSettings({ panelPosition: this.sessionPosition });
        this.send('settings:changed', this.settings);
      } catch {
        this.send('panel:position-error', 'Could not save the panel position. Check storage and try fixing the position again.');
      }
    }
  }

  applySettings(settings: Settings): void {
    this.settings = settings;
    this.window?.setMovable(settings.allowPanelMove);
  }

  /** A settings switch can enable persistence after a session-only drag. */
  positionToPersist(): PanelPosition | null {
    return this.sessionPosition;
  }

  fixPosition(): Settings {
    if (!this.window) throw new Error('Panel is unavailable');
    const { x, y } = this.window.getBounds();
    const settings = databaseService.updateSettings({
      panelPosition: { x, y }, allowPanelMove: false,
      rememberPanelPosition: true, persistPanelPosition: true,
    });
    this.sessionPosition = { x, y };
    this.applySettings(settings);
    return settings;
  }

  resetPosition(): Settings {
    const settings = databaseService.updateSettings({
      panelPosition: null, allowPanelMove: false,
      rememberPanelPosition: DEFAULT_SETTINGS.rememberPanelPosition,
      persistPanelPosition: DEFAULT_SETTINGS.persistPanelPosition,
    });
    this.sessionPosition = null;
    this.firstShow = false;
    this.applySettings(settings);
    this.place(null);
    return settings;
  }

  show(): void {
    const win = this.window;
    if (!win) return;
    const keepPosition = this.firstShow || this.settings.rememberPanelPosition || !this.settings.allowPanelMove;
    this.place(keepPosition ? this.sessionPosition : null);
    this.firstShow = false;
    win.showInactive();
    win.setAlwaysOnTop(true, 'screen-saver');
    win.focus();
    win.webContents.send('panel:shown');
  }

  hide(): void {
    this.window?.hide();
  }

  toggle(): void {
    if (!this.window) return;
    if (this.window.isVisible()) this.hide();
    else this.show();
  }

  isVisible(): boolean {
    return this.window?.isVisible() ?? false;
  }

  /** Used before a programmatic focus change that should not trigger auto-hide. */
  suppressNextBlur(): void {
    this.ignoreNextBlur = true;
  }

  send(channel: string, payload?: unknown): void {
    this.window?.webContents.send(channel, payload);
  }

  get browserWindow(): BrowserWindow | null {
    return this.window;
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __quickclipQuitting: boolean;
}
globalThis.__quickclipQuitting = false;

export const panelService = new PanelService();
