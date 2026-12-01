import { Check, Undo2 } from 'lucide-react';
import { useSnippetStore } from '@/stores/snippet.store';

export function Toast() {
  const toast = useSnippetStore((s) => s.toast);
  if (!toast) return null;

  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-12 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-hairline/80 bg-raised/95 px-3 py-2 text-[13px] text-ink shadow-panel backdrop-blur">
        {!toast.undo && <Check size={14} className="text-accent" />}
        <span>{toast.message}</span>
        {toast.undo && (
          <button
            type="button"
            onClick={toast.undo}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 text-accent hover:bg-accent/10"
          >
            <Undo2 size={13} />
            Undo
          </button>
        )}
      </div>
    </div>
  );
}
