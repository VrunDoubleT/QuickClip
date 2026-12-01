import { useEffect, useRef } from 'react';
import { AlertTriangle, Clipboard } from 'lucide-react';
import { SnippetItem } from './SnippetItem';
import { useSnippetStore } from '@/stores/snippet.store';
import { useSettingsStore } from '@/stores/settings.store';
import { prettyAccelerator } from '@/utils/format';

export function SnippetList() {
  const snippets = useSnippetStore((s) => s.snippets);
  const selectedIndex = useSnippetStore((s) => s.selectedIndex);
  const loading = useSnippetStore((s) => s.loading);
  const error = useSnippetStore((s) => s.error);
  const query = useSnippetStore((s) => s.query);
  const copy = useSnippetStore((s) => s.copy);
  const closeAfterCopy = useSettingsStore((s) => s.settings.closePanelAfterCopy);
  const saveHotkey = useSettingsStore((s) => s.settings.hotkeySave);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    node?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, snippets.length]);

  function handleCopy(id: string) {
    void copy(id).then((copied) => {
      if (copied && closeAfterCopy) void window.quickClip.hidePanel();
    });
  }

  if (error) {
    return (
      <Empty
        icon={<AlertTriangle size={20} className="text-danger" />}
        title="Snippet storage is unavailable"
        body={error}
      />
    );
  }

  if (loading) {
    return <div className="px-4 py-6 text-[12px] text-faint">Loading snippets…</div>;
  }

  if (snippets.length === 0) {
    return query ? (
      <Empty
        icon={<Clipboard size={20} className="text-faint" />}
        title="No match"
        body={`Nothing saved contains "${query}".`}
      />
    ) : (
      <Empty
        icon={<Clipboard size={20} className="text-faint" />}
        title="Nothing saved yet"
        body={`Copy anything, then press ${prettyAccelerator(saveHotkey)} to keep it here.`}
      />
    );
  }

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Saved snippets"
      className="scroll-thin flex-1 space-y-1 overflow-y-auto px-2 py-2"
    >
      {snippets.map((snippet, index) => (
        <SnippetItem
          key={snippet.id}
          snippet={snippet}
          index={index}
          selected={index === selectedIndex}
          onCopy={handleCopy}
        />
      ))}
    </div>
  );
}

function Empty({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
      {icon}
      <p className="text-[13px] text-ink">{title}</p>
      <p className="text-[12px] leading-relaxed text-faint">{body}</p>
    </div>
  );
}
