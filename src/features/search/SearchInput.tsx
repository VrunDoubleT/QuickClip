import { forwardRef } from 'react';
import { Search, X } from 'lucide-react';
import { useSnippetStore } from '@/stores/snippet.store';

export const SearchInput = forwardRef<HTMLInputElement>(function SearchInput(_props, ref) {
  const query = useSnippetStore((s) => s.query);
  const setQuery = useSnippetStore((s) => s.setQuery);

  return (
    <div className="no-drag flex items-center gap-2 border-b border-hairline/70 px-4 py-2.5">
      <Search size={15} className="shrink-0 text-faint" />
      <input
        ref={ref}
        value={query}
        onChange={(event) => void setQuery(event.target.value)}
        aria-label="Search snippets"
        placeholder="Search snippets"
        spellCheck={false}
        autoComplete="off"
        className="w-full select-text bg-transparent text-[13px] text-ink placeholder:text-faint focus:outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={() => void setQuery('')}
          aria-label="Clear search"
          className="shrink-0 rounded p-0.5 text-faint hover:bg-white/5 hover:text-muted"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
});
