import { Menu, Tray, nativeImage, app } from 'electron';
import path from 'node:path';

interface TrayHandlers {
  onOpen: () => void;
  onSaveClipboard: () => void;
  onSettings: () => void;
  onQuit: () => void;
}

class TrayService {
  private tray: Tray | null = null;

  create(handlers: TrayHandlers): void {
    const icon = nativeImage.createFromPath(resolveIconPath());
    this.tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
    this.tray.setToolTip('QuickClip');

    const menu = Menu.buildFromTemplate([
      { label: 'QuickClip', enabled: false },
      { type: 'separator' },
      { label: 'Open QuickClip', click: handlers.onOpen },
      { label: 'Save clipboard', click: handlers.onSaveClipboard },
      { label: 'Settings', click: handlers.onSettings },
      { type: 'separator' },
      { label: 'Quit', click: handlers.onQuit },
    ]);

    this.tray.setContextMenu(menu);
    this.tray.on('click', handlers.onOpen);
  }

  destroy(): void {
    this.tray?.destroy();
    this.tray = null;
  }
}

function resolveIconPath(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'icon.ico')
    : path.join(app.getAppPath(), 'build', 'icon.ico');
}

export const trayService = new TrayService();
