import { ipcMain } from 'electron';
import { clipboardService } from '../services/clipboard.service';
import { panelService } from '../services/panel.service';
import { withResult } from './result';
import type { SaveResult } from '../../src/types';

export function registerClipboardIpc(): void {
  ipcMain.handle('clipboard:save', () =>
    withResult<SaveResult>(() => {
      const result = clipboardService.saveCurrent();
      if (result.outcome !== 'skipped-empty') panelService.send('snippets:changed');
      return result;
    }),
  );
}
