import { contextBridge, ipcRenderer } from 'electron';
import type { QuickClipApi, Settings } from '../src/types';

/**
 * The only bridge between the renderer and the OS. Nothing from Node —
 * no require, process, fs or child_process — is exposed.
 */
const api: QuickClipApi = {
  chooseBackgroundImage: () => ipcRenderer.invoke('settings:choose-image'),
  getSnippetCount: () => ipcRenderer.invoke('snippet:count'),
  onPanelPositionError: (listener) => subscribe('panel:position-error', (_event, message) => listener(String(message))),
  onOpenSettings: (listener) => subscribe('panel:open-settings', () => listener()),
  saveClipboard: () => ipcRenderer.invoke('clipboard:save'),
  getSnippets: () => ipcRenderer.invoke('snippet:list'),
  searchSnippets: (query) => ipcRenderer.invoke('snippet:search', query),
  copySnippet: (id) => ipcRenderer.invoke('snippet:copy', id),
  deleteSnippet: (id) => ipcRenderer.invoke('snippet:delete', id),
  clearSnippets: () => ipcRenderer.invoke('snippet:clear'),
  restoreSnippet: (snippet) => ipcRenderer.invoke('snippet:restore', snippet),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch) => ipcRenderer.invoke('settings:update', patch),
  setPanelPosition: (action) => ipcRenderer.invoke('settings:panel-position', action),
  getHotkeyStatus: () => ipcRenderer.invoke('settings:hotkey-status'),

  hidePanel: async () => ipcRenderer.send('app:hide'),
  showPanel: async () => ipcRenderer.send('app:show'),
  quit: async () => ipcRenderer.send('app:quit'),

  onSnippetsChanged: (listener) => subscribe('snippets:changed', () => listener()),
  onPanelShown: (listener) => subscribe('panel:shown', () => listener()),
  onSettingsChanged: (listener) =>
    subscribe('settings:changed', (_e, settings) => listener(settings as Settings)),
};

function subscribe(
  channel: string,
  handler: (event: Electron.IpcRendererEvent, ...args: unknown[]) => void,
): () => void {
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld('quickClip', api);
