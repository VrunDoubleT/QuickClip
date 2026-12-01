import { useEffect } from 'react';
import { useSnippetStore } from '@/stores/snippet.store';
import { useSettingsStore } from '@/stores/settings.store';

interface Options {
  focusSearch: () => void;
}

/** Keeps the renderer in step with things the main process does on its own. */
export function usePanelEvents({ focusSearch }: Options): void {
  useEffect(() => {
    const unsubscribers = [
      window.quickClip.onPanelPositionError((error) => useSettingsStore.setState({ error })),
      window.quickClip.onOpenSettings(() => useSettingsStore.getState().setView('settings')),
      window.quickClip.onSnippetsChanged(() => {
        void useSnippetStore.getState().load();
      }),
      window.quickClip.onPanelShown(() => {
        useSettingsStore.getState().setView('snippets');
        void useSnippetStore.getState().load();
        focusSearch();
      }),
      window.quickClip.onSettingsChanged((settings) => {
        useSettingsStore.getState().setSettings(settings);
      }),
    ];
    return () => unsubscribers.forEach((off) => off());
  }, [focusSearch]);
}
