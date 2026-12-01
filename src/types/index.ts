/**
 * Types shared between the Electron main process and the React renderer.
 * This is the single source of truth for the IPC contract.
 */

export interface Snippet {
  id: string;
  /** Original content, byte-for-byte as it was on the clipboard. Never reformatted. */
  content: string;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
}

export type MaxSnippets = 500 | 1000 | 5000 | 0; // 0 = unlimited

export interface PanelPosition {
  x: number;
  y: number;
}

export interface Settings {
  allowPanelMove: boolean;
  rememberPanelPosition: boolean;
  persistPanelPosition: boolean;
  panelPosition: PanelPosition | null;
  themeMode: 'color' | 'image';
  backgroundColor: string;
  textColor: string;
  backgroundImage: string;
  imageOpacity: number;
  startWithWindows: boolean;
  closePanelAfterCopy: boolean;
  maxSnippets: MaxSnippets;
  hotkeySave: string;
  hotkeyPanel: string;
}

export const DEFAULT_SETTINGS: Settings = {
  allowPanelMove: false,
  rememberPanelPosition: true,
  persistPanelPosition: true,
  panelPosition: null,
  themeMode: 'color',
  backgroundColor: '#0E0F13',
  textColor: '#E6E8EE',
  backgroundImage: '',
  imageOpacity: 0.35,
  startWithWindows: false,
  closePanelAfterCopy: false,
  maxSnippets: 1000,
  hotkeySave: 'Control+Shift+S',
  hotkeyPanel: 'Control+Shift+Space',
};

export interface HotkeyStatus {
  save: boolean;
  panel: boolean;
}

/** Every IPC handler returns this envelope, so the renderer never throws on a failed call. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type SaveOutcome = 'created' | 'promoted' | 'skipped-empty' | 'error';

export interface SaveResult {
  outcome: SaveOutcome;
  snippet: Snippet | null;
}

export interface QuickClipApi {
  saveClipboard(): Promise<Result<SaveResult>>;
  chooseBackgroundImage(): Promise<Result<string | null>>;
  getSnippetCount(): Promise<Result<number>>;
  onPanelPositionError(listener: (message: string) => void): () => void;
  onOpenSettings(listener: () => void): () => void;
  getSnippets(): Promise<Result<Snippet[]>>;
  searchSnippets(query: string): Promise<Result<Snippet[]>>;
  copySnippet(id: string): Promise<Result<Snippet | null>>;
  deleteSnippet(id: string): Promise<Result<string>>;
  /** Removes every snippet. Returns how many rows were deleted. Not undoable. */
  clearSnippets(): Promise<Result<number>>;
  restoreSnippet(snippet: Snippet): Promise<Result<Snippet>>;
  getSettings(): Promise<Result<Settings>>;
  updateSettings(patch: Partial<Settings>): Promise<Result<Settings>>;
  setPanelPosition(action: 'fix' | 'reset'): Promise<Result<Settings>>;
  getHotkeyStatus(): Promise<Result<HotkeyStatus>>;
  hidePanel(): Promise<void>;
  showPanel(): Promise<void>;
  quit(): Promise<void>;
  /** Main -> renderer: snippets changed (e.g. saved via hotkey or tray while panel was hidden). */
  onSnippetsChanged(listener: () => void): () => void;
  /** Main -> renderer: panel became visible. */
  onPanelShown(listener: () => void): () => void;
  onSettingsChanged(listener: (settings: Settings) => void): () => void;
}

declare global {
  interface Window {
    quickClip: QuickClipApi;
  }
}
