import { create } from 'zustand';
import { DEFAULT_SETTINGS, type HotkeyStatus, type Result, type Settings } from '@shared/index';

interface SettingsState {
  settings: Settings;
  error: string | null;
  saving: boolean;
  hotkeyStatus: HotkeyStatus;
  view: 'snippets' | 'settings';
  load: () => Promise<void>;
  update: (patch: Partial<Settings>) => Promise<void>;
  positionAction: (action: 'fix' | 'reset') => Promise<void>;
  setSettings: (settings: Settings) => void;
  setView: (view: SettingsState['view']) => void;
  toggleView: () => void;
}

let settingsQueue: Promise<void> = Promise.resolve();
let pendingUpdates = 0;

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  error: null,
  saving: false,
  hotkeyStatus: { save: true, panel: true },
  view: 'snippets',

  async load() {
    const [settings, status] = await Promise.all([
      window.quickClip.getSettings(),
      window.quickClip.getHotkeyStatus(),
    ]);
    set({
      settings: settings.ok ? settings.data : DEFAULT_SETTINGS,
      hotkeyStatus: status.ok ? status.data : { save: true, panel: true },
    });
  },

  async update(patch) {
    await saveSettings(() => window.quickClip.updateSettings(patch), set);
  },

  async positionAction(action) {
    await saveSettings(() => window.quickClip.setPanelPosition(action), set);
  },

  setSettings(settings) {
    set({ settings });
  },

  setView(view) {
    set({ view });
  },

  toggleView() {
    set({ view: get().view === 'settings' ? 'snippets' : 'settings' });
  },
}));

async function saveSettings(request: () => Promise<Result<Settings>>, set: (state: Partial<SettingsState>) => void): Promise<void> {
  pendingUpdates++;
  set({ saving: true });
  const task = settingsQueue.then(async () => {
    set({ error: null });
    try {
      const result = await request();
      if (!result.ok) { set({ error: result.error }); return; }
      set({ settings: result.data });
      const status = await window.quickClip.getHotkeyStatus();
      if (status.ok) set({ hotkeyStatus: status.data });
    } catch {
      set({ error: 'Could not save settings. Please try again.' });
    } finally {
      pendingUpdates--;
      set({ saving: pendingUpdates > 0 });
    }
  });
  settingsQueue = task;
  await task;
}
