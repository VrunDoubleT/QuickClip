import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import { SearchInput } from '@/features/search/SearchInput';
import { SnippetList } from '@/features/snippets/SnippetList';
import { SettingsView } from '@/features/settings/SettingsView';
import { Toast } from '@/components/Toast';
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';
import { usePanelEvents } from '@/hooks/usePanelEvents';
import { useSnippetStore } from '@/stores/snippet.store';
import { useSettingsStore } from '@/stores/settings.store';
import { themeVariables } from '@/utils/theme';
import { prettyAccelerator } from '@/utils/format';

export function App() {
  const searchRef = useRef<HTMLInputElement>(null);
  const view = useSettingsStore((s) => s.view);
  const toggleView = useSettingsStore((s) => s.toggleView);
  const saveHotkey = useSettingsStore((s) => s.settings.hotkeySave);
  const count = useSnippetStore((s) => s.totalCount);
  const settings = useSettingsStore((s) => s.settings);

  const focusSearch = useCallback(() => {
    searchRef.current?.focus();
    searchRef.current?.select();
  }, []);
  const blurSearch = useCallback(() => searchRef.current?.blur(), []);

  useEffect(() => {
    void useSettingsStore.getState().load();
    void useSnippetStore.getState().load();
    focusSearch();
  }, [focusSearch]);

  usePanelEvents({ focusSearch });
  useKeyboardNavigation({ focusSearch, blurSearch });

  return (
    <div style={themeVariables(settings) as CSSProperties} className="relative isolate flex h-full flex-col overflow-hidden rounded-xl border border-hairline bg-base text-ink shadow-panel">
      {settings.themeMode === 'image' && settings.backgroundImage && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url("${settings.backgroundImage}")`, opacity: settings.imageOpacity }} />
      )}
      <header title={settings.allowPanelMove ? 'Drag to move QuickClip' : 'Position locked · enable movement in Settings'}
        className={`${settings.allowPanelMove ? 'drag-region cursor-move' : 'no-drag'} flex items-center justify-between border-b border-hairline/70 px-4 py-2.5`}>
        <div className="flex items-baseline gap-2">
          <span className="text-[13px] font-medium tracking-tight text-ink">QuickClip</span>
          <span className="text-[11px] text-faint">{count} saved</span>
        </div>
        <button
          type="button"
          onClick={toggleView}
          aria-label="Settings"
          className="no-drag rounded p-1 text-faint hover:bg-white/5 hover:text-ink"
        >
          <SettingsIcon size={14} />
        </button>
      </header>

      {view === 'snippets' ? (
        <>
          <SearchInput ref={searchRef} />
          <SnippetList />
          <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-hairline/70 px-4 py-2 text-[10.5px] text-faint">
            <Hint keys="↑ ↓" label="Move" />
            <Hint keys="Enter" label="Copy" />
            <Hint keys="Del" label="Delete" />
            <span className="ml-auto font-mono">{prettyAccelerator(saveHotkey)} saves clipboard</span>
          </footer>
        </>
      ) : (
        <SettingsView />
      )}

      <Toast />
    </div>
  );
}

function Hint({ keys, label }: { keys: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <kbd className="rounded border border-hairline bg-raised px-1 py-[1px] font-mono text-[10px] text-muted">
        {keys}
      </kbd>
      {label}
    </span>
  );
}
