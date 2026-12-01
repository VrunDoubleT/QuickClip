import { clipboard } from 'electron';
import { databaseService } from './database.service';
import type { SaveResult } from '../../src/types';

/**
 * Clipboard content is never logged, never written to disk outside the local
 * SQLite file, and never leaves the machine.
 */
class ClipboardService {
  /**
   * Reads the system clipboard and stores it. Whitespace-only content is
   * ignored, but anything stored keeps its original bytes — the trim is only
   * used for the emptiness check.
   */
  saveCurrent(): SaveResult {
    const content = clipboard.readText();

    if (!content || content.trim().length === 0) {
      return { outcome: 'skipped-empty', snippet: null };
    }

    const { snippet, promoted } = databaseService.upsertSnippet(content);
    return { outcome: promoted ? 'promoted' : 'created', snippet };
  }

  write(content: string): void {
    clipboard.writeText(content);
  }
}

export const clipboardService = new ClipboardService();
