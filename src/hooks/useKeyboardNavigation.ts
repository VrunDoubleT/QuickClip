import { useEffect } from 'react';
import { useSnippetStore } from '@/stores/snippet.store';
import { useSettingsStore } from '@/stores/settings.store';

interface Options {
  focusSearch: () => void;
  blurSearch: () => void;
}

/**
 * One window-level handler owns every shortcut inside the panel, so navigation
 * behaves the same whether focus sits in the search box or the list.
 */
export function useKeyboardNavigation({ focusSearch, blurSearch }: Options): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const { snippets, selectedIndex, moveSelection, copy, remove, query } =
        useSnippetStore.getState();
      const { settings, view, setView } = useSettingsStore.getState();
      const selected = snippets[selectedIndex];

      if (event.key === 'Escape') {
        event.preventDefault();
        if (view === 'settings') {
          setView('snippets');
          return;
        }
        if (query) {
          void useSnippetStore.getState().setQuery('');
          return;
        }
        blurSearch();
        void window.quickClip.hidePanel();
        return;
      }

      if (event.ctrlKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setView('snippets');
        focusSearch();
        return;
      }

      if (view === 'settings') return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveSelection(1);
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveSelection(-1);
        return;
      }

      if (event.key === 'Enter' && selected) {
        event.preventDefault();
        void copy(selected.id).then((copied) => {
          if (copied && settings.closePanelAfterCopy) void window.quickClip.hidePanel();
        });
        return;
      }

      // Delete removes the selected snippet, but only when the caret is not
      // sitting inside text the user is editing.
      if (event.key === 'Delete' && selected && !isEditingText(event.target)) {
        event.preventDefault();
        void remove(selected.id);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusSearch, blurSearch]);
}

function isEditingText(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const input = target as HTMLInputElement;
  return (
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
    input.selectionStart !== input.value.length
  );
}
