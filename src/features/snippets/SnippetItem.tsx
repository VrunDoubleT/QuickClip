import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { useSnippetStore } from '@/stores/snippet.store';
import { looksLikeCode, previewOf, relativeTime } from '@/utils/format';
import type { Snippet } from '@shared/index';

interface Props {
  snippet: Snippet;
  index: number;
  selected: boolean;
  onCopy: (id: string) => void;
}

export function SnippetItem({ snippet, index, selected, onCopy }: Props) {
  const expandedId = useSnippetStore((s) => s.expandedId);
  const toggleExpanded = useSnippetStore((s) => s.toggleExpanded);
  const setSelectedIndex = useSnippetStore((s) => s.setSelectedIndex);
  const remove = useSnippetStore((s) => s.remove);

  const expanded = expandedId === snippet.id;
  const preview = previewOf(snippet.content, expanded);
  const mono = looksLikeCode(snippet.content);

  return (
    <div
      role="option"
      aria-selected={selected}
      onMouseEnter={() => setSelectedIndex(index)}
      onClick={() => onCopy(snippet.id)}
      className={`group relative cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
        selected
          ? 'border-accent/40 bg-accent/[0.08]'
          : 'border-transparent hover:border-hairline/60 hover:bg-white/[0.03]'
      }`}
    >
      <pre
        className={`m-0 max-w-full whitespace-pre-wrap break-words text-[12.5px] leading-[1.55] text-ink/90 ${
          mono ? 'font-mono' : 'font-sans'
        }`}
      >
        {preview.text}
      </pre>

      {preview.truncated && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            toggleExpanded(snippet.id);
          }}
          className="mt-1.5 flex items-center gap-1 text-[11px] text-faint hover:text-muted"
        >
          <ChevronDown size={12} />
          Show {preview.hiddenLines} more lines
        </button>
      )}

      {expanded && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            toggleExpanded(snippet.id);
          }}
          className="mt-1.5 flex items-center gap-1 text-[11px] text-faint hover:text-muted"
        >
          <ChevronUp size={12} />
          Collapse
        </button>
      )}

      <div className="mt-1.5 flex items-center justify-between">
        <span className="text-[11px] text-faint">{relativeTime(snippet.createdAt)}</span>
        <button
          type="button"
          aria-label="Delete snippet"
          onClick={(event) => {
            event.stopPropagation();
            void remove(snippet.id);
          }}
          className="rounded p-1 text-faint opacity-0 transition-opacity hover:bg-danger/10 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}
