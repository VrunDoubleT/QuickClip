import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';
import { SCHEMA_SQL, SCHEMA_VERSION } from '../database/schema';
import {
  DEFAULT_SETTINGS,
  type MaxSnippets,
  type PanelPosition,
  type Settings,
  type Snippet,
} from '../../src/types';

interface SnippetRow {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  last_used_at: string | null;
}

const toSnippet = (row: SnippetRow): Snippet => ({
  id: row.id,
  content: row.content,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastUsedAt: row.last_used_at,
});

const nowIso = (): string => new Date().toISOString();

class DatabaseService {
  private db: Database.Database | null = null;
  private lastError: string | null = null;

  /**
   * Database lives in userData (%APPDATA%/QuickClip on Windows), never next to
   * the executable. The portable build sets PORTABLE_EXECUTABLE_DIR, and main.ts
   * redirects userData there before this runs.
   */
  init(): void {
    const dir = app.getPath('userData');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'quickclip.db');

    this.db = new Database(file);
    this.db.exec(SCHEMA_SQL);

    const versionRow = this.db
      .prepare('SELECT version FROM schema_version LIMIT 1')
      .get() as { version: number } | undefined;
    if (!versionRow) {
      this.db.prepare('INSERT INTO schema_version (version) VALUES (?)').run(SCHEMA_VERSION);
    }
    this.lastError = null;
  }

  get healthy(): boolean {
    return this.db !== null;
  }

  get error(): string | null {
    return this.lastError;
  }

  private require(): Database.Database {
    if (!this.db) throw new Error('Snippet storage is unavailable.');
    return this.db;
  }

  // ---------------------------------------------------------------- snippets

  listSnippets(limit = -1): Snippet[] {
    const rows = this.require()
      .prepare('SELECT * FROM snippets ORDER BY created_at DESC LIMIT ?')
      .all(limit) as SnippetRow[];
    return rows.map(toSnippet);
  }

  searchSnippets(query: string, limit = -1): Snippet[] {
    const trimmed = query.trim();
    if (!trimmed) return this.listSnippets(limit);
    const rows = this.require()
      .prepare(
        `SELECT * FROM snippets
         WHERE content LIKE ? ESCAPE '\\'
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .all(`%${escapeLike(trimmed)}%`, limit) as SnippetRow[];
    return rows.map(toSnippet);
  }

  countSnippets(): number {
    return (this.require().prepare('SELECT COUNT(*) AS count FROM snippets').get() as { count: number }).count;
  }

  getSnippet(id: string): Snippet | null {
    const row = this.require().prepare('SELECT * FROM snippets WHERE id = ?').get(id) as
      | SnippetRow
      | undefined;
    return row ? toSnippet(row) : null;
  }

  /**
   * Insert, or promote an identical existing snippet back to the top.
   * Returns the row plus which of the two happened.
   */
  upsertSnippet(content: string): { snippet: Snippet; promoted: boolean } {
    const db = this.require();
    const ts = nowIso();

    const existing = db.prepare('SELECT * FROM snippets WHERE content = ?').get(content) as
      | SnippetRow
      | undefined;

    if (existing) {
      db.prepare('UPDATE snippets SET created_at = ?, updated_at = ? WHERE id = ?').run(
        ts,
        ts,
        existing.id,
      );
      return { snippet: { ...toSnippet(existing), createdAt: ts, updatedAt: ts }, promoted: true };
    }

    const snippet: Snippet = {
      id: randomUUID(),
      content,
      createdAt: ts,
      updatedAt: ts,
      lastUsedAt: null,
    };
    db.prepare(
      'INSERT INTO snippets (id, content, created_at, updated_at, last_used_at) VALUES (?, ?, ?, ?, ?)',
    ).run(snippet.id, snippet.content, snippet.createdAt, snippet.updatedAt, null);

    this.enforceLimit();
    return { snippet, promoted: false };
  }

  /** Re-insert a deleted snippet with its original identity (undo). */
  restoreSnippet(snippet: Snippet): Snippet {
    this.require()
      .prepare(
        `INSERT INTO snippets (id, content, created_at, updated_at, last_used_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(content) DO NOTHING`,
      )
      .run(
        snippet.id,
        snippet.content,
        snippet.createdAt,
        snippet.updatedAt,
        snippet.lastUsedAt,
      );
    return this.getSnippet(snippet.id) ?? snippet;
  }

  touchSnippet(id: string): void {
    this.require()
      .prepare('UPDATE snippets SET last_used_at = ? WHERE id = ?')
      .run(nowIso(), id);
  }

  deleteSnippet(id: string): void {
    this.require().prepare('DELETE FROM snippets WHERE id = ?').run(id);
  }

  /** Removes every snippet. Returns the number of rows deleted. */
  clearSnippets(): number {
    const info = this.require().prepare('DELETE FROM snippets').run();
    return info.changes;
  }

  /** Trim the oldest rows once the configured ceiling is passed. */
  enforceLimit(): void {
    const max = this.getSettings().maxSnippets;
    if (max === 0) return;
    this.require()
      .prepare(
        `DELETE FROM snippets
         WHERE id NOT IN (
           SELECT id FROM snippets ORDER BY created_at DESC LIMIT ?
         )`,
      )
      .run(max);
  }

  // ---------------------------------------------------------------- settings

  getSettings(): Settings {
    if (!this.db) return { ...DEFAULT_SETTINGS };
    const rows = this.db.prepare('SELECT key, value FROM settings').all() as {
      key: string;
      value: string;
    }[];
    const stored = new Map(rows.map((r) => [r.key, r.value]));
    return {
      allowPanelMove: readBool(stored.get('allowPanelMove'), DEFAULT_SETTINGS.allowPanelMove),
      rememberPanelPosition: readBool(stored.get('rememberPanelPosition'), DEFAULT_SETTINGS.rememberPanelPosition),
      persistPanelPosition: readBool(stored.get('persistPanelPosition'), DEFAULT_SETTINGS.persistPanelPosition),
      panelPosition: readPosition(stored.get('panelPosition')),
      themeMode: stored.get('themeMode') === 'image' ? 'image' : 'color',
      backgroundColor: stored.get('backgroundColor') || DEFAULT_SETTINGS.backgroundColor,
      textColor: stored.get('textColor') || DEFAULT_SETTINGS.textColor,
      backgroundImage: stored.get('backgroundImage') || '',
      imageOpacity: stored.has('imageOpacity') ? Math.min(1, Math.max(0, Number(stored.get('imageOpacity')) || 0)) : DEFAULT_SETTINGS.imageOpacity,
      startWithWindows: readBool(stored.get('startWithWindows'), DEFAULT_SETTINGS.startWithWindows),
      closePanelAfterCopy: readBool(
        stored.get('closePanelAfterCopy'),
        DEFAULT_SETTINGS.closePanelAfterCopy,
      ),
      maxSnippets: readMax(stored.get('maxSnippets')),
      hotkeySave: stored.get('hotkeySave') || DEFAULT_SETTINGS.hotkeySave,
      hotkeyPanel: stored.get('hotkeyPanel') || DEFAULT_SETTINGS.hotkeyPanel,
    };
  }

  updateSettings(patch: Partial<Settings>): Settings {
    const db = this.require();
    const stmt = db.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    );
    const write = db.transaction((entries: [string, string][]) => {
      for (const [key, value] of entries) stmt.run(key, value);
    });
    write(Object.entries(patch).map(([k, v]) => [k, k === 'panelPosition' ? JSON.stringify(v) : String(v)] as [string, string]));
    return this.getSettings();
  }

  close(): void {
    this.db?.close();
    this.db = null;
  }

  markError(message: string): void {
    this.lastError = message;
  }
}

function readBool(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined) return fallback;
  return raw === 'true';
}

function readPosition(raw: string | undefined): PanelPosition | null {
  try {
    const position: unknown = JSON.parse(raw ?? 'null');
    if (typeof position !== 'object' || position === null) return null;
    const { x, y } = position as Record<string, unknown>;
    return typeof x === 'number' && Number.isFinite(x) && typeof y === 'number' && Number.isFinite(y)
      ? { x: Math.round(x), y: Math.round(y) } : null;
  } catch { return null; }
}

function readMax(raw: string | undefined): MaxSnippets {
  const n = Number(raw);
  return ([500, 1000, 5000, 0] as number[]).includes(n)
    ? (n as MaxSnippets)
    : DEFAULT_SETTINGS.maxSnippets;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export const databaseService = new DatabaseService();
