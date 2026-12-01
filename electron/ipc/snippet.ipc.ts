import { ipcMain } from 'electron';
import { databaseService } from '../services/database.service';
import { clipboardService } from '../services/clipboard.service';
import { panelService } from '../services/panel.service';
import { withResult } from './result';
import type { Snippet } from '../../src/types';

export function registerSnippetIpc(): void {
  ipcMain.handle('snippet:count', () => withResult(() => databaseService.countSnippets()));
  ipcMain.handle('snippet:list', () => withResult<Snippet[]>(() => databaseService.listSnippets()));

  ipcMain.handle('snippet:search', (_event, query: unknown) =>
    withResult<Snippet[]>(() =>
      databaseService.searchSnippets(typeof query === 'string' ? query : ''),
    ),
  );

  ipcMain.handle('snippet:copy', (_event, id: unknown) =>
    withResult<Snippet | null>(() => {
      if (typeof id !== 'string') return null;
      const snippet = databaseService.getSnippet(id);
      if (!snippet) return null;
      // Always the full original content, not the truncated preview.
      clipboardService.write(snippet.content);
      databaseService.touchSnippet(id);
      return snippet;
    }),
  );

  ipcMain.handle('snippet:delete', (_event, id: unknown) =>
    withResult<string>(() => {
      if (typeof id !== 'string') throw new Error('Invalid snippet id');
      databaseService.deleteSnippet(id);
      return id;
    }),
  );

  ipcMain.handle('snippet:clear', () =>
    withResult<number>(() => {
      const removed = databaseService.clearSnippets();
      panelService.send('snippets:changed');
      return removed;
    }),
  );

  ipcMain.handle('snippet:restore', (_event, snippet: unknown) =>
    withResult<Snippet>(() => {
      if (!isSnippet(snippet)) throw new Error('Invalid snippet');
      const restored = databaseService.restoreSnippet(snippet);
      panelService.send('snippets:changed');
      return restored;
    }),
  );
}

function isSnippet(value: unknown): value is Snippet {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === 'string' && typeof candidate.content === 'string'
    && typeof candidate.createdAt === 'string' && typeof candidate.updatedAt === 'string'
    && (candidate.lastUsedAt === null || typeof candidate.lastUsedAt === 'string');
}
