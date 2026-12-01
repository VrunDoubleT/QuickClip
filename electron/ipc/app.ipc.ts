import { app, ipcMain } from 'electron';
import { panelService } from '../services/panel.service';

export function registerAppIpc(): void {
  ipcMain.on('app:hide', () => panelService.hide());
  ipcMain.on('app:show', () => panelService.show());
  ipcMain.on('app:quit', () => {
    globalThis.__quickclipQuitting = true;
    app.quit();
  });
}
